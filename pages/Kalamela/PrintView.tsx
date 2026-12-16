import React, { useState } from 'react';
import { formatDateIST, formatNowDateTimeIST } from '../../utils/datetime';
import { useNavigate } from 'react-router-dom';
import { Button } from '../../components/ui';
import { ArrowLeft, Download } from 'lucide-react';
import { useKalamelaPrintData } from '../../hooks/queries';
import { api } from '../../services/api';
import { useToast } from '../../components/Toast';

export const PrintView: React.FC = () => {
  const navigate = useNavigate();
  const { addToast } = useToast();
  const [downloading, setDownloading] = useState(false);
  
  // Use TanStack Query
  const { data, isLoading: loading, isError } = useKalamelaPrintData();

  const handleDownload = async () => {
    try {
      setDownloading(true);
      await api.downloadOfficialRegistrationPdf(data?.district_name);
    } catch (err: any) {
      addToast(err.message || 'Failed to download the registration form', 'error');
    } finally {
      setDownloading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="space-y-4">
        <Button variant="outline" size="sm" onClick={() => navigate('/kalamela/official/preview')}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>
        <p className="text-textMuted">Could not load the registration form.</p>
      </div>
    );
  }

  const paymentDate = data.payment?.created_on || data.payment_date;
  const totalPaid = data.total_amount_to_pay ?? data.total_amount_paid ?? 0;
  const individualEvents = data.individual_event_participations || {};
  const groupEvents = data.group_event_participations || {};

  return (
    <>
      {/* Non-Printable Header */}
      <div className="no-print mb-6 flex items-center gap-4">
        <Button variant="outline" size="sm" onClick={() => navigate('/kalamela/official/preview')}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-textDark">Print Registration Form</h1>
          <p className="text-sm text-textMuted mt-1">Print your Kalamela registration details</p>
        </div>
        <Button variant="primary" size="sm" onClick={handleDownload} isLoading={downloading}>
          <Download className="w-4 h-4 mr-2" />
          Download PDF
        </Button>
      </div>

      {/* Printable Content */}
      <div className="print-content bg-white p-8 max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8 border-b-2 border-gray-300 pb-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">CSI Madhya Kerala Diocese</h1>
          <h2 className="text-2xl font-semibold text-gray-700 mb-1">Youth Movement</h2>
          <h3 className="text-xl text-gray-600">Kalamela Registration Form</h3>
        </div>

        {/* Unit Details */}
        <div className="mb-8 bg-gray-50 p-4 rounded-lg">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-gray-600 mb-1">Clergy District</p>
              <p className="font-semibold text-gray-900">{data.district_name}</p>
            </div>
            {paymentDate && (
              <div>
                <p className="text-sm text-gray-600 mb-1">Payment Date</p>
                <p className="font-semibold text-gray-900">
                  {formatDateIST(paymentDate)}
                </p>
              </div>
            )}
            <div>
              <p className="text-sm text-gray-600 mb-1">Total Amount Paid</p>
              <p className="font-semibold text-gray-900">Rs.{totalPaid}</p>
            </div>
          </div>
        </div>

        {/* Individual Events */}
        {Object.keys(individualEvents).length > 0 && (
          <div className="mb-8">
            <h3 className="text-xl font-bold text-gray-900 mb-4 border-b border-gray-300 pb-2">
              Individual Event Registrations
            </h3>
            {Object.entries(individualEvents).map(([eventName, participants], eventIdx) => (
              <div key={eventIdx} className="mb-6">
                <h4 className="font-semibold text-gray-800 mb-3 text-lg">
                  {eventIdx + 1}. {eventName}
                </h4>
                <table className="w-full border-collapse border border-gray-300">
                  <thead>
                    <tr className="bg-gray-100">
                      <th className="border border-gray-300 px-4 py-2 text-left text-sm">Sl. No.</th>
                      <th className="border border-gray-300 px-4 py-2 text-left text-sm">Chest Number</th>
                      <th className="border border-gray-300 px-4 py-2 text-left text-sm">Participant Name</th>
                      <th className="border border-gray-300 px-4 py-2 text-left text-sm">Unit</th>
                    </tr>
                  </thead>
                  <tbody>
                    {participants.map((participant: any, idx: number) => (
                      <tr key={idx}>
                        <td className="border border-gray-300 px-4 py-2 text-sm">{idx + 1}</td>
                        <td className="border border-gray-300 px-4 py-2 text-sm font-medium">
                          {participant.participant_chest_number || participant.chest_number}
                        </td>
                        <td className="border border-gray-300 px-4 py-2 text-sm">{participant.participant_name}</td>
                        <td className="border border-gray-300 px-4 py-2 text-sm">
                          {participant.participant_unit || 'N/A'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </div>
        )}

        {/* Group Events */}
        {Object.keys(groupEvents).length > 0 && (
          <div className="mb-8">
            <h3 className="text-xl font-bold text-gray-900 mb-4 border-b border-gray-300 pb-2">
              Group Event Registrations
            </h3>
            {Object.entries(groupEvents).map(([eventName, units], eventIdx) => {
              const teams = Array.isArray(units)
                ? units
                : Object.entries(units || {}).map(([unitName, members]) => {
                    const list = Array.isArray(members) ? members : [];
                    return {
                      unit_name: unitName,
                      chest_number: list[0]?.participant_chest_number || list[0]?.chest_number,
                      members: list.map((member: any) => ({
                        name: member.participant_name || member.name,
                        chest_number: member.participant_chest_number || member.chest_number,
                      })),
                    };
                  });
              return (
              <div key={eventIdx} className="mb-6">
                <h4 className="font-semibold text-gray-800 mb-3 text-lg">
                  {eventIdx + 1}. {eventName}
                </h4>
                {teams.map((team: any, teamIdx: number) => (
                  <div key={teamIdx} className="mb-4">
                    <p className="font-medium text-gray-700 mb-2">
                      {team.unit_name || `Team ${teamIdx + 1}`} — Chest Number: {team.chest_number}
                    </p>
                    <table className="w-full border-collapse border border-gray-300">
                      <thead>
                        <tr className="bg-gray-100">
                          <th className="border border-gray-300 px-4 py-2 text-left text-sm">Sl. No.</th>
                          <th className="border border-gray-300 px-4 py-2 text-left text-sm">Participant Name</th>
                          <th className="border border-gray-300 px-4 py-2 text-left text-sm">Chest Number</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(team.members || []).map((member: any, idx: number) => (
                          <tr key={idx}>
                            <td className="border border-gray-300 px-4 py-2 text-sm">{idx + 1}</td>
                            <td className="border border-gray-300 px-4 py-2 text-sm">{member.name}</td>
                            <td className="border border-gray-300 px-4 py-2 text-sm">{member.chest_number}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ))}
              </div>
              );
            })}
          </div>
        )}

        {/* Footer */}
        <div className="mt-12 pt-8 border-t-2 border-gray-300">
          <div className="grid grid-cols-2 gap-8">
            <div>
              <p className="text-sm text-gray-600 mb-8">District Chairman Signature:</p>
              <div className="border-b border-gray-400 w-3/4"></div>
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-8">Date:</p>
              <div className="border-b border-gray-400 w-3/4"></div>
            </div>
          </div>
          
          <div className="mt-8 text-center text-sm text-gray-600">
            <p>Generated on: {formatNowDateTimeIST()}</p>
            <p className="mt-2">For official use only - CSI Madhya Kerala Diocese Youth Movement</p>
          </div>
        </div>
      </div>

      <style>{`
        @media print {
          .no-print {
            display: none !important;
          }
          
          .print-content {
            max-width: 100%;
            padding: 0;
          }

          .print-content h3,
          .print-content h4 {
            break-after: avoid;
          }

          .print-content thead {
            display: table-header-group;
          }

          .print-content tr,
          .print-content > div:last-child {
            break-inside: avoid;
          }
          
          body {
            background: white;
          }
          
          @page {
            size: A4;
            margin: 15mm;
          }
        }
      `}</style>
    </>
  );
};


