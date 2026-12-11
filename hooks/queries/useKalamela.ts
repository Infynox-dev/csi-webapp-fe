import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../services/api';
import { kalamelaKey, queryKeys } from '../../constants/queryKeys';
import { useToast } from '../../components/Toast';
import { getAuthToken } from '../../services/auth';

// ============ QUERIES ============

// Get individual events
export const useIndividualEvents = () => {
  return useQuery({
    queryKey: queryKeys.kalamela.events.individual(),
    queryFn: async () => {
      const response = await api.getIndividualEvents();
      return response.data;
    },
  });
};

// Get group events
export const useGroupEvents = () => {
  return useQuery({
    queryKey: queryKeys.kalamela.events.group(),
    queryFn: async () => {
      const response = await api.getGroupEvents();
      return response.data;
    },
  });
};

// Get all events (combined)
export const useAllEvents = () => {
  const individual = useIndividualEvents();
  const group = useGroupEvents();

  return {
    individualEvents: individual.data ?? [],
    groupEvents: group.data ?? [],
    isLoading: individual.isLoading || group.isLoading,
    error: individual.error || group.error,
    refetch: () => {
      individual.refetch();
      group.refetch();
    },
  };
};

// Get participants for an event
export const useEventParticipants = (eventId: number, eventType?: 'individual' | 'group') => {
  return useQuery({
    queryKey: queryKeys.kalamela.participants(eventId),
    queryFn: async () => {
      if (eventType === 'individual') {
        const response = await api.getIndividualEventParticipants(eventId);
        return response.data;
      } else {
        const response = await api.getGroupEventParticipants(eventId);
        return response.data;
      }
    },
    enabled: !!eventId && !!eventType,
  });
};

// Get all participants (for official view)
export const useAllParticipants = () => {
  return useQuery({
    queryKey: queryKeys.kalamela.allParticipants(),
    queryFn: async () => {
      const response = await api.getKalamelaParticipants();
      return response.data;
    },
  });
};

// Get Kalamela payments (admin)
export const useKalamelaPayments = () => {
  return useQuery({
    queryKey: queryKeys.kalamela.payments(),
    queryFn: async () => {
      const response = await api.getKalamelaAdminPayments();
      return response.data;
    },
    retry: 1,
    staleTime: 30000, // 30 seconds
  });
};

// Get Kalamela appeals
export const useKalamelaAppeals = () => {
  return useQuery({
    queryKey: queryKeys.kalamela.appeals(),
    queryFn: async () => {
      const response = await api.getKalamelaAppeals();
      return response.data;
    },
  });
};

// Get scores for an event
export const useEventScores = (eventId: number, eventType?: 'individual' | 'group') => {
  return useQuery({
    queryKey: queryKeys.kalamela.scores(eventId),
    queryFn: async () => {
      if (eventType === 'individual') {
        const response = await api.getIndividualEventScores(eventId);
        return response.data;
      } else {
        const response = await api.getGroupEventScores(eventId);
        return response.data;
      }
    },
    enabled: !!eventId && !!eventType,
  });
};

// Get scores for an individual event by event name (includes unit_name and district_name)
export const useIndividualEventScoresByName = (eventName: string) => {
  return useQuery({
    queryKey: kalamelaKey('scores', 'individual', 'event', eventName),
    queryFn: async () => {
      const response = await api.getIndividualEventScoresByName(eventName);
      return response.data;
    },
    enabled: !!eventName,
    staleTime: 30 * 1000, // 30 seconds
  });
};

// Get scores for a group event by event name (includes unit_name and district_name)
export const useGroupEventScoresByName = (eventName: string) => {
  return useQuery({
    queryKey: kalamelaKey('scores', 'group', 'event', eventName),
    queryFn: async () => {
      const response = await api.getGroupEventScoresByName(eventName);
      return response.data;
    },
    enabled: !!eventName,
    staleTime: 30 * 1000, // 30 seconds
  });
};

// Get Kalamela results
export const useKalamelaResults = () => {
  return useQuery({
    queryKey: queryKeys.kalamela.results(),
    queryFn: async () => {
      const response = await api.getKalamelaResults();
      return response.data;
    },
  });
};

// Get official home data
export const useKalamelaOfficialHome = () => {
  return useQuery({
    queryKey: queryKeys.kalamela.officialHome(),
    queryFn: async () => {
      const response = await api.getKalamelaOfficialHome();
      return response.data;
    },
  });
};

// ============ PARTICIPANT SELECTION QUERIES ============

// Get eligible members for individual event selection
export const useEligibleIndividualMembers = (eventId: number) => {
  return useQuery({
    queryKey: kalamelaKey('eligibleMembers', 'individual', eventId),
    queryFn: async () => {
      const response = await api.selectIndividualEvent(eventId);
      return response.data;
    },
    enabled: !!eventId,
  });
};

// Get eligible members for group event selection
export const useEligibleGroupMembers = (eventId: number) => {
  return useQuery({
    queryKey: kalamelaKey('eligibleMembers', 'group', eventId),
    queryFn: async () => {
      const response = await api.selectGroupEvent(eventId);
      return response.data;
    },
    enabled: !!eventId,
  });
};

// ============ SCORING QUERIES ============

// Get all admin individual participants (grouped by event name)
export const useAdminIndividualParticipants = () => {
  return useQuery({
    queryKey: kalamelaKey('admin', 'participants', 'individual'),
    queryFn: async () => {
      const response = await api.getAdminIndividualParticipants();
      return response.data;
    },
    retry: 1,
    staleTime: 30000,
  });
};

// Get all admin group participants (grouped by event name and team)
export const useAdminGroupParticipants = () => {
  return useQuery({
    queryKey: kalamelaKey('admin', 'participants', 'group'),
    queryFn: async () => {
      const response = await api.getAdminGroupParticipants();
      return response.data;
    },
    retry: 1,
    staleTime: 30000,
  });
};

// Get individual event scoring data - fetches all participants and filters by event
export const useIndividualEventScoring = (eventId: number, eventName?: string) => {
  const eventsQuery = useIndividualEvents();
  const participantsQuery = useAdminIndividualParticipants();
  
  // Find event name from eventId if not provided
  const resolvedEventName = eventName || eventsQuery.data?.find((e: any) => e.id === eventId)?.name;
  
  return useQuery({
    queryKey: kalamelaKey('scoring', 'individual', eventId, resolvedEventName),
    queryFn: async () => {
      // Get participants for this specific event
      const allParticipants = participantsQuery.data || {};
      const eventParticipants = resolvedEventName ? allParticipants[resolvedEventName] || [] : [];
      
      return {
        event_id: eventId,
        event_name: resolvedEventName || 'Unknown Event',
        participants: eventParticipants.map((p: any) => ({
          participant_id: p.participant_id,
          event_participation_id: p.individual_event_participation_id,
          participant_name: p.participant_name,
          chest_number: p.participant_chest_number || '-',
          unit_name: p.participant_unit || 'Unknown Unit',
          district_name: p.participant_district || 'Unknown District',
          seniority_category: p.seniority_category || 'N/A',
        })),
      };
    },
    enabled: !!eventId && !!resolvedEventName && !participantsQuery.isLoading && !eventsQuery.isLoading,
  });
};

// Get group event scoring data - fetches all participants and filters by event
export const useGroupEventScoring = (eventId: number, eventName?: string) => {
  const eventsQuery = useGroupEvents();
  const participantsQuery = useAdminGroupParticipants();
  
  // Find event name from eventId if not provided
  const resolvedEventName = eventName || eventsQuery.data?.find((e: any) => e.id === eventId)?.name;
  
  return useQuery({
    queryKey: kalamelaKey('scoring', 'group', eventId, resolvedEventName),
    queryFn: async () => {
      // Get participants for this specific event
      const allParticipants = participantsQuery.data || {};
      const eventTeams = resolvedEventName ? allParticipants[resolvedEventName] || {} : {};
      
      // Transform teams data
      const teams = Object.entries(eventTeams).map(([chestNumber, members]: [string, any]) => ({
        participation_id: members[0]?.group_event_participation_id || 0,
        chest_number: chestNumber,
        unit_name: members[0]?.participant_unit || 'Unknown Unit',
        district_name: members[0]?.participant_district || 'Unknown District',
        members: members.map((m: any) => ({
          name: m.participant_name,
          participant_id: m.participant_id,
        })),
      }));
      
      return {
        event_id: eventId,
        event_name: resolvedEventName || 'Unknown Event',
        teams,
      };
    },
    enabled: !!eventId && !!resolvedEventName && !participantsQuery.isLoading && !eventsQuery.isLoading,
  });
};

// Get admin home data (for score management)
export const useKalamelaAdminHome = () => {
  return useQuery({
    queryKey: kalamelaKey('adminHome'),
    queryFn: async () => {
      const response = await api.getKalamelaAdminHome();
      return response.data;
    },
  });
};

// Get events with schedules
export const useEventsWithSchedules = () => {
  return useQuery({
    queryKey: kalamelaKey('events', 'with-schedules'),
    queryFn: async () => {
      const response = await api.getEventsWithSchedules();
      return response.data;
    },
  });
};

// Get admin individual scores
export const useAdminIndividualScores = () => {
  return useQuery({
    queryKey: kalamelaKey('scores', 'individual', 'all'),
    queryFn: async () => {
      const response = await api.getAdminIndividualScores();
      return response.data;
    },
  });
};

// Get admin group scores
export const useAdminGroupScores = () => {
  return useQuery({
    queryKey: kalamelaKey('scores', 'group', 'all'),
    queryFn: async () => {
      const response = await api.getAdminGroupScores();
      return response.data;
    },
  });
};

// ============ PAYMENT PREVIEW ============

// Get payment preview data
export const useKalamelaPaymentPreview = () => {
  return useQuery({
    queryKey: kalamelaKey('paymentPreview'),
    queryFn: async () => {
      const response = await api.getOfficialPreview();
      return response.data;
    },
  });
};

// ============ PUBLIC/RESULTS QUERIES ============

// Get public kalamela results
export const usePublicKalamelaResults = () => {
  return useQuery({
    queryKey: kalamelaKey('publicResults'),
    queryFn: async () => {
      const response = await api.getPublicKalamelaResults();
      return response.data;
    },
    staleTime: 2 * 60 * 1000,
  });
};

// Get top performers
export const useKalamelaTopPerformers = () => {
  return useQuery({
    queryKey: kalamelaKey('topPerformers'),
    queryFn: async () => {
      const response = await api.getKalamelaTopPerformers();
      return response.data;
    },
    staleTime: 2 * 60 * 1000,
  });
};

// ============ PUBLIC APPEAL QUERIES ============

// Check appeal eligibility
export const useCheckAppealEligibility = () => {
  const { addToast } = useToast();
  return useMutation({
    mutationFn: async ({ chestNumber, eventName }: { chestNumber: string; eventName: string }) => {
      const response = await api.checkAppealEligibility(chestNumber, eventName);
      return response.data;
    },
    onError: (error: any) => {
      addToast(error.message || 'Failed to check appeal eligibility', 'error');
    },
  });
};

// Submit appeal
export const useSubmitAppeal = () => {
  const { addToast } = useToast();
  return useMutation({
    mutationFn: async (payload: {
      participant_id: number;
      chest_number: string;
      event_name: string;
      statement: string;
      payment_type: string;
    }) => {
      const response = await api.submitAppeal(payload);
      return response.data;
    },
    onSuccess: () => {
      addToast('Appeal submitted successfully', 'success');
    },
    onError: (error: any) => {
      addToast(error.message || 'Failed to submit appeal', 'error');
    },
  });
};

// Get appeal status
export const useAppealStatus = (participantId?: number, chestNumber?: string) => {
  return useQuery({
    queryKey: kalamelaKey('appealStatus', participantId, chestNumber),
    queryFn: async () => {
      const response = await api.getAppealStatus(participantId, chestNumber);
      return response.data;
    },
    enabled: !!(participantId || chestNumber),
    staleTime: 30 * 1000, // 30 seconds
  });
};

// Get print view data
export const useKalamelaPrintData = () => {
  return useQuery({
    queryKey: kalamelaKey('printData'),
    queryFn: async () => {
      const response = await api.getKalamelaPrintData();
      return response.data;
    },
  });
};

// Get admin unit-wise results
// refresh: Optional boolean to force refresh server cache (default: false)
export const useKalamelaUnitWiseResults = (refresh?: boolean) => {
  return useQuery({
    queryKey: kalamelaKey('adminResults', 'unit-wise', refresh),
    queryFn: async () => {
      const response = await api.getKalamelaUnitWiseResults(refresh);
      return response.data;
    },
  });
};

// Get admin district-wise results
export const useKalamelaDistrictWiseResults = () => {
  return useQuery({
    queryKey: kalamelaKey('adminResults', 'district-wise'),
    queryFn: async () => {
      const response = await api.getKalamelaDistrictWiseResults();
      return response.data;
    },
  });
};

// Get admin results (deprecated - use specific hooks instead)
export const useKalamelaAdminResults = () => {
  return useQuery({
    queryKey: kalamelaKey('adminResults'),
    queryFn: async () => {
      const response = await api.getKalamelaAdminResults();
      return response.data;
    },
  });
};

// ============ CATEGORY QUERIES ============

// Get all categories
export const useKalamelaCategories = () => {
  return useQuery({
    queryKey: queryKeys.kalamela.categories.list(),
    queryFn: async () => {
      const response = await api.getKalamelaCategories();
      return response.data;
    },
  });
};

// Get category by ID
export const useKalamelaCategoryById = (categoryId: number) => {
  return useQuery({
    queryKey: queryKeys.kalamela.categories.detail(categoryId),
    queryFn: async () => {
      const response = await api.getKalamelaCategoryById(categoryId);
      return response.data;
    },
    enabled: !!categoryId,
  });
};

// ============ CATEGORY MUTATIONS ============

// Create category
export const useCreateKalamelaCategory = () => {
  const queryClient = useQueryClient();
  const { addToast } = useToast();

  return useMutation({
    mutationFn: async (data: { name: string; description?: string }) => {
      return api.createKalamelaCategory(data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.kalamela.categories.all() });
      addToast('Category created successfully', 'success');
    },
    onError: (error: any) => {
      addToast(error.message || 'Failed to create category', 'error');
    },
  });
};

// Update category
export const useUpdateKalamelaCategory = () => {
  const queryClient = useQueryClient();
  const { addToast } = useToast();

  return useMutation({
    mutationFn: async ({ categoryId, data }: { categoryId: number; data: { name?: string; description?: string } }) => {
      return api.updateKalamelaCategory(categoryId, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.kalamela.categories.all() });
      addToast('Category updated successfully', 'success');
    },
    onError: (error: any) => {
      addToast(error.message || 'Failed to update category', 'error');
    },
  });
};

// Delete category
export const useDeleteKalamelaCategory = () => {
  const queryClient = useQueryClient();
  const { addToast } = useToast();

  return useMutation({
    mutationFn: async (categoryId: number) => {
      return api.deleteKalamelaCategory(categoryId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.kalamela.categories.all() });
      addToast('Category deleted successfully', 'success');
    },
    onError: (error: any) => {
      addToast(error.message || 'Failed to delete category', 'error');
    },
  });
};

// ============ REGISTRATION FEE QUERIES ============

// Get all registration fees
export const useRegistrationFees = () => {
  return useQuery({
    queryKey: queryKeys.kalamela.registrationFees.list(),
    queryFn: async () => {
      const response = await api.getRegistrationFees();
      return response.data;
    },
  });
};

// Get registration fee by ID
export const useRegistrationFeeById = (feeId: number) => {
  return useQuery({
    queryKey: queryKeys.kalamela.registrationFees.detail(feeId),
    queryFn: async () => {
      const response = await api.getRegistrationFeeById(feeId);
      return response.data;
    },
    enabled: !!feeId,
  });
};

// ============ REGISTRATION FEE MUTATIONS ============

// Create registration fee
export const useCreateRegistrationFee = () => {
  const queryClient = useQueryClient();
  const { addToast } = useToast();

  return useMutation({
    mutationFn: async (data: { name: string; event_type: 'individual' | 'group'; amount: number }) => {
      return api.createRegistrationFee(data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.kalamela.registrationFees.all() });
      addToast('Registration fee created successfully', 'success');
    },
    onError: (error: any) => {
      addToast(error.message || 'Failed to create registration fee', 'error');
    },
  });
};

// Update registration fee
export const useUpdateRegistrationFee = () => {
  const queryClient = useQueryClient();
  const { addToast } = useToast();

  return useMutation({
    mutationFn: async ({ feeId, data }: { feeId: number; data: { name?: string; event_type?: 'individual' | 'group'; amount?: number } }) => {
      return api.updateRegistrationFee(feeId, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.kalamela.registrationFees.all() });
      addToast('Registration fee updated successfully', 'success');
    },
    onError: (error: any) => {
      addToast(error.message || 'Failed to update registration fee', 'error');
    },
  });
};

// Delete registration fee
export const useDeleteRegistrationFee = () => {
  const queryClient = useQueryClient();
  const { addToast } = useToast();

  return useMutation({
    mutationFn: async (feeId: number) => {
      return api.deleteRegistrationFee(feeId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.kalamela.registrationFees.all() });
      addToast('Registration fee deleted successfully', 'success');
    },
    onError: (error: any) => {
      addToast(error.message || 'Failed to delete registration fee', 'error');
    },
  });
};

// ============ MUTATIONS ============

// Create individual event
export const useCreateIndividualEvent = () => {
  const queryClient = useQueryClient();
  const { addToast } = useToast();

  return useMutation({
    mutationFn: async (data: { name: string; description?: string; category_id?: number }) => {
      const token = getAuthToken();
      if (!token) throw new Error('Authentication required');
      
      return api.createAdminIndividualEvent(data, token);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.kalamela.events.individual() });
      addToast('Individual event created successfully', 'success');
    },
    onError: (error: any) => {
      addToast(error.message || 'Failed to create individual event', 'error');
    },
  });
};

// Create group event
export const useCreateGroupEvent = () => {
  const queryClient = useQueryClient();
  const { addToast } = useToast();

  return useMutation({
    mutationFn: async (data: { 
      name: string; 
      description?: string; 
      min_allowed_limit?: number; 
      max_allowed_limit?: number; 
      per_unit_allowed_limit?: number 
    }) => {
      const token = getAuthToken();
      if (!token) throw new Error('Authentication required');
      
      return api.createAdminGroupEvent(data, token);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.kalamela.events.group() });
      addToast('Group event created successfully', 'success');
    },
    onError: (error: any) => {
      addToast(error.message || 'Failed to create group event', 'error');
    },
  });
};

// Update individual event
export const useUpdateIndividualEvent = () => {
  const queryClient = useQueryClient();
  const { addToast } = useToast();

  return useMutation({
    mutationFn: async ({ eventId, data }: { eventId: number; data: { name?: string; description?: string; category_id?: number } }) => {
      return api.updateIndividualEvent(eventId, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.kalamela.events.individual() });
      addToast('Event updated successfully', 'success');
    },
    onError: () => {
      addToast('Failed to update event', 'error');
    },
  });
};

// Update group event
export const useUpdateGroupEvent = () => {
  const queryClient = useQueryClient();
  const { addToast } = useToast();

  return useMutation({
    mutationFn: async ({ eventId, data }: { 
      eventId: number; 
      data: { 
        name?: string; 
        description?: string; 
        min_allowed_limit?: number; 
        max_allowed_limit?: number; 
        per_unit_allowed_limit?: number 
      } 
    }) => {
      return api.updateGroupEvent(eventId, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.kalamela.events.group() });
      addToast('Event updated successfully', 'success');
    },
    onError: () => {
      addToast('Failed to update event', 'error');
    },
  });
};

// Delete individual event
export const useDeleteIndividualEvent = () => {
  const queryClient = useQueryClient();
  const { addToast } = useToast();

  return useMutation({
    mutationFn: async (eventId: number) => {
      return api.deleteEvent(eventId, 'INDIVIDUAL');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.kalamela.events.individual() });
      addToast('Event deleted successfully', 'success');
    },
    onError: () => {
      addToast('Failed to delete event', 'error');
    },
  });
};

// Delete group event
export const useDeleteGroupEvent = () => {
  const queryClient = useQueryClient();
  const { addToast } = useToast();

  return useMutation({
    mutationFn: async (eventId: number) => {
      return api.deleteEvent(eventId, 'GROUP');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.kalamela.events.group() });
      addToast('Event deleted successfully', 'success');
    },
    onError: () => {
      addToast('Failed to delete event', 'error');
    },
  });
};

// Approve Kalamela payment
export const useApproveKalamelaPayment = () => {
  const queryClient = useQueryClient();
  const { addToast } = useToast();

  return useMutation({
    mutationFn: async (paymentId: number) => {
      return api.approveKalamelaPayment(paymentId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.kalamela.payments() });
      addToast('Payment approved successfully', 'success');
    },
    onError: (error: any) => {
      addToast(error.message || 'Failed to approve payment', 'error');
    },
  });
};

// Decline Kalamela payment
export const useDeclineKalamelaPayment = () => {
  const queryClient = useQueryClient();
  const { addToast } = useToast();

  return useMutation({
    mutationFn: async ({ paymentId, reason }: { paymentId: number; reason: string }) => {
      return api.declineKalamelaPayment(paymentId, reason);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.kalamela.payments() });
      addToast('Payment declined', 'success');
    },
    onError: (error: any) => {
      addToast(error.message || 'Failed to decline payment', 'error');
    },
  });
};

// Resolve Kalamela appeal
export const useResolveKalamelaAppeal = () => {
  const queryClient = useQueryClient();
  const { addToast } = useToast();

  return useMutation({
    mutationFn: async ({ appealId, reply }: { appealId: number; reply: string }) => {
      return api.resolveKalamelaAppeal(appealId, reply);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.kalamela.appeals() });
      addToast('Appeal resolved', 'success');
    },
    onError: (error: any) => {
      addToast(error.message || 'Failed to resolve appeal', 'error');
    },
  });
};

// Register participant for individual event
export const useRegisterIndividualParticipant = () => {
  const queryClient = useQueryClient();
  const { addToast } = useToast();

  return useMutation({
    mutationFn: async ({ eventId, memberId }: { eventId: number; memberId: number }) => {
      return api.registerIndividualParticipant(eventId, memberId);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.kalamela.participants(variables.eventId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.kalamela.allParticipants() });
      queryClient.invalidateQueries({ queryKey: queryKeys.kalamela.officialHome() });
      addToast('Participant registered successfully', 'success');
    },
    onError: (error: any) => {
      addToast(error.message || 'Failed to register participant', 'error');
    },
  });
};

// Add individual participant (for selection page)
export const useAddIndividualParticipant = () => {
  const queryClient = useQueryClient();
  const { addToast } = useToast();

  return useMutation({
    mutationFn: async (data: { individual_event_id: number; participant_id: number; seniority_category: string }) => {
      return api.addIndividualParticipant(data);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: kalamelaKey('eligibleMembers', 'individual', variables.individual_event_id) });
      queryClient.invalidateQueries({ queryKey: kalamelaKey('districtMembers') });
      queryClient.invalidateQueries({ queryKey: queryKeys.kalamela.officialHome() });
      addToast('Participant added successfully', 'success');
    },
    onError: (error: any) => {
      // Error message is now properly parsed from the API response
      addToast(error.message || 'Failed to add participant', 'error');
    },
  });
};

// Add group participants (for selection page)
export const useAddGroupParticipants = () => {
  const queryClient = useQueryClient();
  const { addToast } = useToast();

  return useMutation({
    mutationFn: async (data: { group_event_id: number; participant_ids: number[] }) => {
      return api.addGroupParticipants(data);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: kalamelaKey('eligibleMembers', 'group', variables.group_event_id) });
      queryClient.invalidateQueries({ queryKey: queryKeys.kalamela.officialHome() });
      addToast('Team registered successfully', 'success');
    },
    onError: (error: any) => {
      addToast(error.message || 'Failed to register team', 'error');
    },
  });
};

// Submit kalamela payment
export const useSubmitKalamelaPayment = () => {
  const queryClient = useQueryClient();
  const { addToast } = useToast();

  return useMutation({
    mutationFn: async (data: { amount: number; payment_reference?: string; proof?: File }) => {
      return api.submitKalamelaPayment(data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: kalamelaKey('paymentPreview') });
      queryClient.invalidateQueries({ queryKey: queryKeys.kalamela.officialHome() });
      addToast('Payment submitted successfully', 'success');
    },
    onError: (error: any) => {
      addToast(error.message || 'Failed to submit payment', 'error');
    },
  });
};

// Register participants for group event
export const useRegisterGroupParticipants = () => {
  const queryClient = useQueryClient();
  const { addToast } = useToast();

  return useMutation({
    mutationFn: async ({ eventId, memberIds }: { eventId: number; memberIds: number[] }) => {
      return api.registerGroupParticipants(eventId, memberIds);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.kalamela.participants(variables.eventId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.kalamela.allParticipants() });
      queryClient.invalidateQueries({ queryKey: queryKeys.kalamela.officialHome() });
      addToast('Team registered successfully', 'success');
    },
    onError: (error: any) => {
      addToast(error.message || 'Failed to register team', 'error');
    },
  });
};

// Remove participant (individual or group)
export const useRemoveParticipant = () => {
  const queryClient = useQueryClient();
  const { addToast } = useToast();

  return useMutation({
    mutationFn: async ({ participantId, eventId, eventType }: { 
      participantId: number; 
      eventId: number;
      eventType: 'individual' | 'group';
    }) => {
      if (eventType === 'individual') {
        return api.removeIndividualParticipant(participantId);
      } else {
        return api.removeGroupParticipant(participantId);
      }
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.kalamela.participants(variables.eventId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.kalamela.allParticipants() });
      queryClient.invalidateQueries({ queryKey: queryKeys.kalamela.officialHome() });
      queryClient.invalidateQueries({ queryKey: kalamelaKey('participants') });
      addToast('Participant removed successfully', 'success');
    },
    onError: (error: any) => {
      addToast(error.message || 'Failed to remove participant', 'error');
    },
  });
};

// Submit scores
export const useSubmitScores = () => {
  const queryClient = useQueryClient();
  const { addToast } = useToast();

  return useMutation({
    mutationFn: async ({ eventId, eventType, scores }: { eventId: number; eventType: 'individual' | 'group'; scores: any[] }) => {
      if (eventType === 'individual') {
        return api.submitIndividualEventScores(eventId, scores);
      } else {
        return api.submitGroupEventScores(eventId, scores);
      }
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.kalamela.scores(variables.eventId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.kalamela.results() });
      addToast('Scores submitted successfully', 'success');
    },
    onError: (error: any) => {
      addToast(error.message || 'Failed to submit scores', 'error');
    },
  });
};

// ============ KALAMELA RULES QUERIES ============

// Get all rules grouped by category
export const useKalamelaRulesGrouped = () => {
  return useQuery({
    queryKey: kalamelaKey('rules', 'grouped'),
    queryFn: async () => {
      return await api.getKalamelaRulesGrouped();
    },
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
  });
};

// Get all rules as list
export const useKalamelaRules = (params?: {
  category?: 'age_restriction' | 'participation_limit' | 'fee';
  active_only?: boolean;
}) => {
  return useQuery({
    queryKey: kalamelaKey('rules', 'list', params),
    queryFn: async () => {
      return await api.getKalamelaRules(params);
    },
  });
};

// Get single rule by ID
export const useKalamelaRuleById = (ruleId: number) => {
  return useQuery({
    queryKey: kalamelaKey('rules', 'detail', ruleId),
    queryFn: async () => {
      return await api.getKalamelaRuleById(ruleId);
    },
    enabled: !!ruleId,
  });
};

// ============ KALAMELA RULES MUTATIONS ============

// Update rule
export const useUpdateKalamelaRule = () => {
  const queryClient = useQueryClient();
  const { addToast } = useToast();

  return useMutation({
    mutationFn: async ({ ruleId, data }: { 
      ruleId: number; 
      data: { rule_value?: string; display_name?: string; description?: string; is_active?: boolean } 
    }) => {
      return api.updateKalamelaRule(ruleId, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: kalamelaKey('rules') });
      addToast('Rule updated successfully', 'success');
    },
    onError: (error: any) => {
      addToast(error.message || 'Failed to update rule', 'error');
    },
  });
};

// Create rule
export const useCreateKalamelaRule = () => {
  const queryClient = useQueryClient();
  const { addToast } = useToast();

  return useMutation({
    mutationFn: async (data: {
      rule_key: string;
      rule_category: 'age_restriction' | 'participation_limit' | 'fee';
      rule_value: string;
      display_name: string;
      description?: string;
      is_active?: boolean;
    }) => {
      return api.createKalamelaRule(data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: kalamelaKey('rules') });
      addToast('Rule created successfully', 'success');
    },
    onError: (error: any) => {
      addToast(error.message || 'Failed to create rule', 'error');
    },
  });
};

// Delete rule
export const useDeleteKalamelaRule = () => {
  const queryClient = useQueryClient();
  const { addToast } = useToast();

  return useMutation({
    mutationFn: async (ruleId: number) => {
      return api.deleteKalamelaRule(ruleId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: kalamelaKey('rules') });
      addToast('Rule deleted successfully', 'success');
    },
    onError: (error: any) => {
      addToast(error.message || 'Failed to delete rule', 'error');
    },
  });
};

// ============ DISTRICT MEMBERS QUERIES ============

// Get all district members for participant selection
export const useDistrictMembers = (params?: {
  event_id?: number;
  event_type?: 'individual' | 'group';
  unit_id?: number;
  participation_category?: 'Junior' | 'Senior' | 'Ineligible';
  search?: string;
}) => {
  return useQuery({
    queryKey: kalamelaKey('districtMembers', params),
    queryFn: async () => {
      return await api.getDistrictMembers(params);
    },
  });
};

