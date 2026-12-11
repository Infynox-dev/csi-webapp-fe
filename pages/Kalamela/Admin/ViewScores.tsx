import { kalamelaKey } from '../../../constants/queryKeys';
import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, Badge, Button } from '../../../components/ui';
import { 
  Plus, Calendar, Users, Trophy, 
  CheckCircle2, Clock, BarChart3, Award, Search,
  ChevronRight, ChevronDown, ChevronUp
} from 'lucide-react';
import { useIndividualEvents, useGroupEvents } from '../../../hooks/queries';
import { api } from '../../../services/api';
import { useQuery } from '@tanstack/react-query';

type TabType = 'individual' | 'group';

// Number of pending items to show initially before "View More"
const PENDING_ITEMS_LIMIT = 6;

export const ViewScores: React.FC = () => {
  const navigate = useNavigate();
  
  const [activeTab, setActiveTab] = useState<TabType>('individual');
  const [searchTerm, setSearchTerm] = useState('');
  
  // Collapsible section states
  const [isResultsExpanded, setIsResultsExpanded] = useState(true);
  const [isPendingExpanded, setIsPendingExpanded] = useState(true);
  const [showAllPending, setShowAllPending] = useState(false);
  
  // Use TanStack Query for events
  const { data: individualEventsData, isLoading: loadingIndividual } = useIndividualEvents();
  const { data: groupEventsData, isLoading: loadingGroup } = useGroupEvents();
  
  // Scores queries
  const { data: individualScoresData, isLoading: loadingIndScores } = useQuery({
    queryKey: kalamelaKey('scores', 'individual', 'all'),
    queryFn: async () => {
      const response = await api.getAdminIndividualScores();
      return response.data.results_dict || {};
    },
  });
  
  const { data: groupScoresData, isLoading: loadingGroupScores } = useQuery({
    queryKey: kalamelaKey('scores', 'group', 'all'),
    queryFn: async () => {
      const response = await api.getAdminGroupScores();
      return response.data.results_dict || {};
    },
  });
  
  const loading = loadingIndividual || loadingGroup || loadingIndScores || loadingGroupScores;
  
  // Filter to only show active events
  const individualEvents = (individualEventsData ?? []).filter((event: any) => event.is_active === true);
  const groupEvents = (groupEventsData ?? []).filter((event: any) => event.is_active === true);
  const individualScores = individualScoresData ?? {};
  const groupScores = groupScoresData ?? {};
  
  const events = activeTab === 'individual' ? individualEvents : groupEvents;
  const scores = activeTab === 'individual' ? individualScores : groupScores;

  // Filter events by search AND exclude events with scores by default
  const filteredEvents = useMemo(() => {
    // First, filter out events that have scores
    let filtered = events.filter((event: any) => !scores[event.name]);
    
    // Then apply search filter if search term exists
    if (searchTerm) {
      filtered = filtered.filter((event: any) => 
        event.name.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    return filtered;
  }, [events, scores, searchTerm]);

  // Events with scores (for viewing results)
  const eventsWithScores = useMemo(() => {
    let filtered = events.filter((event: any) => scores[event.name]);
    
    // Apply search filter if search term exists
    if (searchTerm) {
      filtered = filtered.filter((event: any) => 
        event.name.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    return filtered;
  }, [events, scores, searchTerm]);

  // Only show events without scores
  const eventsWithoutScores = filteredEvents;

  // Calculate stats
  const stats = useMemo(() => {
    const totalEvents = events.length;
    const scoredEvents = events.filter((e: any) => scores[e.name]).length;
    const pendingEvents = totalEvents - scoredEvents;
    const progressPercent = totalEvents > 0 ? Math.round((scoredEvents / totalEvents) * 100) : 0;
    
    // Count total participants/teams scored
    let totalScored = 0;
    Object.values(scores).forEach((eventScores: any) => {
      if (Array.isArray(eventScores)) totalScored += eventScores.length;
    });
    
    return { totalEvents, scoredEvents, pendingEvents, progressPercent, totalScored };
  }, [events, scores]);

  if (loading) {
    return (
      <div className="space-y-6 animate-slide-in">
        <div className="h-10 bg-gradient-to-r from-gray-200 to-gray-100 rounded-lg w-72 animate-pulse"></div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-24 bg-gray-100 rounded-xl animate-pulse"></div>
          ))}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-40 bg-gray-100 rounded-xl animate-pulse"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-slide-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-textDark tracking-tight flex items-center gap-3">
            <div className="p-2 bg-gradient-to-br from-primary to-primary/70 rounded-xl shadow-lg shadow-primary/20">
              <Trophy className="w-6 h-6 text-white" />
            </div>
            Score Management
          </h1>
          <p className="mt-2 text-sm text-textMuted">
            Add and manage event scores with automatic grade calculation
          </p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-primary/15 rounded-lg">
              <Calendar className="w-5 h-5 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold text-textDark">{stats.totalEvents}</p>
              <p className="text-xs text-textMuted">Total Events</p>
            </div>
          </div>
        </Card>
        
        <Card className="bg-gradient-to-br from-success/10 to-success/5 border-success/20">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-success/15 rounded-lg">
              <CheckCircle2 className="w-5 h-5 text-success" />
            </div>
            <div>
              <p className="text-2xl font-bold text-textDark">{stats.scoredEvents}</p>
              <p className="text-xs text-textMuted">Scored</p>
            </div>
          </div>
        </Card>
        
        <Card className="bg-gradient-to-br from-warning/10 to-warning/5 border-warning/20">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-warning/15 rounded-lg">
              <Clock className="w-5 h-5 text-warning" />
            </div>
            <div>
              <p className="text-2xl font-bold text-textDark">{stats.pendingEvents}</p>
              <p className="text-xs text-textMuted">Pending</p>
            </div>
          </div>
        </Card>
        
        <Card className="bg-gradient-to-br from-purple-500/10 to-purple-500/5 border-purple-500/20">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-purple-500/15 rounded-lg">
              <Award className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-textDark">{stats.totalScored}</p>
              <p className="text-xs text-textMuted">Entries Scored</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Progress Bar */}
      <Card className="bg-gradient-to-r from-bgLight to-white">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-primary" />
            <span className="text-sm font-medium text-textDark">Scoring Progress</span>
          </div>
          <span className="text-sm font-bold text-primary">{stats.progressPercent}%</span>
        </div>
        <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
          <div 
            className="h-full bg-gradient-to-r from-primary to-success rounded-full transition-all duration-500 ease-out"
            style={{ width: `${stats.progressPercent}%` }}
          />
        </div>
        <p className="text-xs text-textMuted mt-2">
          {stats.scoredEvents} of {stats.totalEvents} {activeTab} events have been scored
        </p>
      </Card>

      {/* Tabs & Search */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="flex bg-bgLight p-1 rounded-xl gap-1">
          <button
            onClick={() => setActiveTab('individual')}
            className={`px-5 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200 flex items-center gap-2 ${
              activeTab === 'individual'
                ? 'bg-white text-primary shadow-md'
                : 'text-textMuted hover:text-textDark'
            }`}
          >
            <Calendar className="w-4 h-4" />
            Individual
            <Badge variant={activeTab === 'individual' ? 'primary' : 'light'} className="ml-1">
              {individualEvents.length}
            </Badge>
          </button>
          <button
            onClick={() => setActiveTab('group')}
            className={`px-5 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200 flex items-center gap-2 ${
              activeTab === 'group'
                ? 'bg-white text-success shadow-md'
                : 'text-textMuted hover:text-textDark'
            }`}
          >
            <Users className="w-4 h-4" />
            Group
            <Badge variant={activeTab === 'group' ? 'success' : 'light'} className="ml-1">
              {groupEvents.length}
            </Badge>
          </button>
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-textMuted" />
          <input
            type="text"
            placeholder="Search events..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 border border-borderColor rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
          />
        </div>
      </div>

      {/* Event Results - SHOWN FIRST for easier access */}
      {eventsWithScores.length > 0 && (
        <div className="bg-white rounded-xl border border-borderColor overflow-hidden shadow-sm">
          {/* Collapsible Header */}
          <button
            onClick={() => setIsResultsExpanded(!isResultsExpanded)}
            className="w-full flex items-center justify-between p-4 bg-gradient-to-r from-success/10 to-success/5 hover:from-success/15 hover:to-success/10 transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 bg-success/20 rounded-lg">
                <CheckCircle2 className="w-5 h-5 text-success" />
              </div>
              <h2 className="text-lg font-bold text-textDark">Event Results</h2>
              <Badge variant="success">{eventsWithScores.length}</Badge>
            </div>
            <div className="flex items-center gap-2 text-textMuted">
              <span className="text-sm hidden sm:inline">
                {isResultsExpanded ? 'Click to collapse' : 'Click to expand'}
              </span>
              {isResultsExpanded ? (
                <ChevronUp className="w-5 h-5" />
              ) : (
                <ChevronDown className="w-5 h-5" />
              )}
            </div>
          </button>
          
          {/* Collapsible Content */}
          {isResultsExpanded && (
            <div className="p-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {eventsWithScores.map((event: any) => {
                  const eventScores = scores[event.name] || [];
                  const scoreCount = Array.isArray(eventScores) ? eventScores.length : 0;
                  
                  return (
                    <Card 
                      key={event.id} 
                      className="group hover:shadow-lg transition-all duration-300 border-l-4 border-l-success bg-gradient-to-r from-success/5 to-transparent"
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1">
                          <h3 className="font-bold text-textDark group-hover:text-success transition-colors">
                            {event.name}
                          </h3>
                          {event.description && (
                            <p className="text-xs text-textMuted mt-1 line-clamp-1">{event.description}</p>
                          )}
                        </div>
                        <Badge variant="success" className="flex-shrink-0">Scored</Badge>
                      </div>
                      
                      <div className="flex items-center gap-2 mb-3 text-xs text-textMuted">
                        <Award className="w-4 h-4" />
                        <span>{scoreCount} {activeTab === 'individual' ? 'participants' : 'teams'} scored</span>
                      </div>
                      
                      <div className="flex items-center justify-between pt-3 border-t border-borderColor/50">
                        <span className="text-xs text-textMuted">
                          {activeTab === 'individual' ? 'Individual Event' : 'Group Event'}
                        </span>
                        <Button
                          variant="primary"
                          size="sm"
                          className="group-hover:shadow-md transition-shadow"
                          onClick={() => {
                            const encodedEventName = encodeURIComponent(event.name);
                            navigate(`/kalamela/admin/scores/results/${activeTab}/${encodedEventName}`);
                          }}
                        >
                          View Results
                          <ChevronRight className="w-4 h-4 ml-1 group-hover:translate-x-0.5 transition-transform" />
                        </Button>
                      </div>
                    </Card>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Events Pending Score Entry - with pagination */}
      {eventsWithoutScores.length > 0 && (
        <div className="bg-white rounded-xl border border-borderColor overflow-hidden shadow-sm">
          {/* Collapsible Header */}
          <button
            onClick={() => setIsPendingExpanded(!isPendingExpanded)}
            className="w-full flex items-center justify-between p-4 bg-gradient-to-r from-warning/10 to-warning/5 hover:from-warning/15 hover:to-warning/10 transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 bg-warning/20 rounded-lg">
                <Clock className="w-5 h-5 text-warning" />
              </div>
              <h2 className="text-lg font-bold text-textDark">Pending Score Entry</h2>
              <Badge variant="warning">{eventsWithoutScores.length}</Badge>
            </div>
            <div className="flex items-center gap-2 text-textMuted">
              <span className="text-sm hidden sm:inline">
                {isPendingExpanded ? 'Click to collapse' : 'Click to expand'}
              </span>
              {isPendingExpanded ? (
                <ChevronUp className="w-5 h-5" />
              ) : (
                <ChevronDown className="w-5 h-5" />
              )}
            </div>
          </button>
          
          {/* Collapsible Content with pagination */}
          {isPendingExpanded && (
            <div className="p-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {(showAllPending ? eventsWithoutScores : eventsWithoutScores.slice(0, PENDING_ITEMS_LIMIT)).map((event: any) => (
                  <Card 
                    key={event.id} 
                    className="group hover:shadow-lg transition-all duration-300 border-l-4 border-l-warning bg-gradient-to-r from-warning/5 to-transparent"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <h3 className="font-bold text-textDark group-hover:text-primary transition-colors">
                          {event.name}
                        </h3>
                        {event.description && (
                          <p className="text-xs text-textMuted mt-1 line-clamp-1">{event.description}</p>
                        )}
                      </div>
                      <Badge variant="warning" className="flex-shrink-0">Pending</Badge>
                    </div>
                    
                    <div className="flex items-center justify-between pt-3 border-t border-borderColor/50">
                      <span className="text-xs text-textMuted">
                        {activeTab === 'individual' ? 'Individual Event' : 'Group Event'}
                      </span>
                      <Button
                        variant="success"
                        size="sm"
                        seasonWrite
                        className="group-hover:shadow-md transition-shadow"
                        onClick={() => {
                          console.log('Navigating to:', `/kalamela/admin/scores/${activeTab}/${event.id}/add`);
                          navigate(`/kalamela/admin/scores/${activeTab}/${event.id}/add`);
                        }}
                      >
                        <Plus className="w-4 h-4 mr-1" />
                        Add Scores
                        <ChevronRight className="w-4 h-4 ml-1 group-hover:translate-x-0.5 transition-transform" />
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
              
              {/* View More / View Less button */}
              {eventsWithoutScores.length > PENDING_ITEMS_LIMIT && (
                <div className="mt-6 text-center">
                  <Button
                    variant="outline"
                    onClick={() => setShowAllPending(!showAllPending)}
                    className="px-6"
                  >
                    {showAllPending ? (
                      <>
                        <ChevronUp className="w-4 h-4 mr-2" />
                        Show Less
                      </>
                    ) : (
                      <>
                        <ChevronDown className="w-4 h-4 mr-2" />
                        View All {eventsWithoutScores.length} Pending Events
                      </>
                    )}
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Empty State */}
      {eventsWithoutScores.length === 0 && eventsWithScores.length === 0 && (
        <Card className="text-center py-16 bg-gradient-to-b from-bgLight to-white">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            {searchTerm ? (
              <Search className="w-8 h-8 text-gray-400" />
            ) : (
              <Trophy className="w-8 h-8 text-gray-400" />
            )}
          </div>
          <h3 className="text-lg font-semibold text-textDark mb-2">
            {searchTerm ? 'No events found' : `No ${activeTab} events available`}
          </h3>
          <p className="text-textMuted mb-6">
            {searchTerm 
              ? `No events match "${searchTerm}"`
              : 'No events have been created yet'
            }
          </p>
          {searchTerm ? (
            <Button variant="outline" onClick={() => setSearchTerm('')}>
              Clear Search
            </Button>
          ) : (
            <Button variant="primary" onClick={() => navigate('/kalamela/admin/events')}>
              Manage Events
            </Button>
          )}
        </Card>
      )}
    </div>
  );
};
