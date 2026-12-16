import React, { useState, useRef, useEffect, useSyncExternalStore } from 'react';
import {
  Menu, 
  X, 
  Bell, 
  LayoutDashboard, 
  Users, 
  UserCheck,
  Building,
  Download,
  FileText, 
  Settings, 
  LogOut, 
  ChevronDown,
  ChevronRight,
  User,
  ArrowRightLeft,
  UserPlus,
  Shield,
  Calendar,
  Trophy,
  Star,
  CreditCard,
  MessageSquare,
  BarChart3,
  Tag,
  KeyRound,
  Clock,
  Archive,
  Droplets,
  BookOpen,
  MapPin,
} from 'lucide-react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { APP_NAME } from '../constants';
import { getAuthUser, clearAuthToken, clearAuthUser } from '../services/auth';
import { AuthUser } from '../types';
import { useApplicationForm } from '../hooks/queries';
import { canAccessUnitChangeRequests } from '../pages/UnitRegistration/utils';
import { UnitRemovedMembersNotice } from './UnitRemovedMembersNotice';
import { KalamelaSeasonBar } from './KalamelaSeasonBar';
import { clearKalamelaSeason, getKalamelaSeasonId, isKalamelaStaffPath, subscribeKalamelaSeason } from '../services/kalamelaSeason';

interface LayoutProps {
  children: React.ReactNode;
}

interface NavItemType {
  label: string;
  path: string;
  icon: React.ReactNode;
}

interface NavSubGroup {
  label: string;
  items: NavItemType[];
  defaultOpen?: boolean;
}

type UserRoleType = 'admin' | 'official' | 'unit' | 'bloodbank' | 'public';

interface NavGroup {
  label: string;
  defaultOpen?: boolean;
  roles?: UserRoleType[];
  items?: NavItemType[];        // Flat items directly under this group
  subGroups?: NavSubGroup[];    // Nested collapsible sub-groups
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Youth',
    defaultOpen: true,
    roles: ['admin'],
    subGroups: [
      {
        label: 'Overview',
        defaultOpen: true,
        items: [
          { label: 'Dashboard', path: '/admin/dashboard', icon: <LayoutDashboard size={18} /> },
        ],
      },
      {
        label: 'Units Management',
        items: [
          { label: 'All Units', path: '/admin/units', icon: <Building size={18} /> },
          { label: 'Not Onboarded', path: '/admin/units/not-onboarded', icon: <UserPlus size={18} /> },
          { label: 'Officials', path: '/admin/officials', icon: <Shield size={18} /> },
          { label: 'Councilors', path: '/admin/councilors', icon: <UserCheck size={18} /> },
          { label: 'Members', path: '/admin/members', icon: <Users size={18} /> },
        ],
      },
      {
        label: 'Change Requests',
        items: [
          { label: 'Transfer Requests', path: '/admin/requests/transfers', icon: <ArrowRightLeft size={18} /> },
          { label: 'Info Changes', path: '/admin/requests/member-info', icon: <FileText size={18} /> },
          { label: 'Official Changes', path: '/admin/requests/officials', icon: <Shield size={18} /> },
          { label: 'Councilor Changes', path: '/admin/requests/councilors', icon: <UserCheck size={18} /> },
          { label: 'Member Add Requests', path: '/admin/requests/member-add', icon: <UserPlus size={18} /> },
          { label: 'Archive Concerns', path: '/admin/requests/archived-member-concerns', icon: <Archive size={18} /> },
        ],
      },
      {
        label: 'Data & Reports',
        items: [
          { label: 'Export Data', path: '/admin/export', icon: <Download size={18} /> },
          { label: 'Unit Payments', path: '/admin/payments', icon: <CreditCard size={18} /> },
          { label: 'Archive Members', path: '/admin/archived-members', icon: <Archive size={18} /> },
          { label: 'Blood Bank', path: '/admin/blood-donor-search', icon: <Droplets size={18} /> },
        ],
      },
      {
        label: 'Site Settings',
        items: [
          { label: 'Site Settings', path: '/admin/site-settings', icon: <Settings size={18} /> },
          { label: 'Payment Settings', path: '/admin/payments/settings', icon: <Settings size={18} /> },
          { label: 'User Management', path: '/admin/user-management', icon: <KeyRound size={18} /> },
        ],
      },
    ],
  },
  {
    label: 'Conference',
    defaultOpen: false,
    roles: ['admin'],
    items: [
      { label: 'Conferences', path: '/admin/conference/home', icon: <Calendar size={18} /> },
      { label: 'District Officials', path: '/admin/conference/officials', icon: <Shield size={18} /> },
      { label: 'Delegate Info', path: '/admin/conference/info', icon: <FileText size={18} /> },
      { label: 'Payment Info', path: '/admin/conference/payments', icon: <CreditCard size={18} /> },
    ],
  },
  {
    label: 'Kalamela',
    defaultOpen: false,
    roles: ['admin'],
    subGroups: [
      {
        label: 'Admin',
        items: [
          { label: 'Events', path: '/kalamela/admin/events', icon: <Calendar size={18} /> },
          { label: 'Schedules', path: '/kalamela/admin/schedules', icon: <Clock size={18} /> },
          { label: 'Master Data', path: '/kalamela/admin/master-data', icon: <Tag size={18} /> },
          { label: 'Score Entry', path: '/kalamela/admin/scores', icon: <Star size={18} /> },
          { label: 'Results', path: '/kalamela/admin/results', icon: <Trophy size={18} /> },
          { label: 'Payments', path: '/kalamela/admin/payments', icon: <CreditCard size={18} /> },
          { label: 'Appeals', path: '/kalamela/admin/appeals', icon: <MessageSquare size={18} /> },
        ],
      },
      {
        label: 'Public',
        items: [
          { label: 'Public Results', path: '/kalamela/results', icon: <BarChart3 size={18} /> },
          { label: 'Top Performers', path: '/kalamela/top-performers', icon: <Trophy size={18} /> },
        ],
      },
    ],
  },
  {
    label: 'Unit Registration',
    defaultOpen: true,
    roles: ['unit'],
    items: [
      { label: 'Registration', path: '/register/wizard', icon: <FileText size={18} /> },
      { label: 'Archived Members', path: '/unit/archived-members', icon: <Archive size={18} /> },
      { label: 'Member Locations', path: '/unit/update-locations', icon: <MapPin size={18} /> },
      { label: 'My Requests', path: '/unit/my-requests', icon: <ArrowRightLeft size={18} /> },
      { label: 'New Change Request', path: '/unit/change-request', icon: <FileText size={18} /> },
    ],
  },
  {
    label: 'Kalamela Registration',
    defaultOpen: true,
    roles: ['official'],
    items: [
      { label: 'Registration', path: '/kalamela/official/home', icon: <Calendar size={18} /> },
      { label: 'View Participants', path: '/kalamela/official/participants', icon: <Users size={18} /> },
      { label: 'Payment', path: '/kalamela/official/preview', icon: <CreditCard size={18} /> },
    ],
  },
  {
    label: 'Yuvalokham',
    defaultOpen: false,
    roles: ['admin'],
    items: [
      { label: 'YM Portal', path: '/yuvalokham/admin/dashboard', icon: <BookOpen size={18} /> },
    ],
  },
  {
    label: 'Blood Bank',
    defaultOpen: true,
    roles: ['bloodbank'],
    items: [
      { label: 'Blood Donor Search', path: '/admin/blood-donor-search', icon: <Droplets size={18} /> },
    ],
  },
];

// Helper function to get user role from localStorage
const getUserRole = (): UserRoleType => {
  const userType = localStorage.getItem('user_type');
  if (userType === '1') return 'admin';
  if (userType === '4') return 'bloodbank';
  if (userType === '2') return 'unit';
  if (userType === '3') return 'official';
  return 'public';
};

// Shared nav link list renderer
const NavItemList: React.FC<{ items: NavItemType[]; indent?: boolean }> = ({ items, indent = false }) => {
  const location = useLocation();
  return (
    <div className={`space-y-0.5 mt-1 ${indent ? 'pl-3' : ''}`}>
      {items.map((item) => (
        <NavLink
          key={item.path}
          to={item.path}
          className={({ isActive }) =>
            `group flex items-center px-3 py-2 text-sm font-medium rounded-md transition-all
            ${isActive ? 'bg-primary/10 text-primary' : 'text-textMuted hover:bg-bgLight hover:text-textDark'}`
          }
        >
          <span className={`mr-3 ${location.pathname.startsWith(item.path) ? 'text-primary' : 'text-textMuted group-hover:text-textDark'}`}>
            {item.icon}
          </span>
          {item.label}
        </NavLink>
      ))}
    </div>
  );
};

// Collapsible sub-group (second level)
const NavSubGroupComponent: React.FC<{ subGroup: NavSubGroup }> = ({ subGroup }) => {
  const [isOpen, setIsOpen] = useState(subGroup.defaultOpen ?? false);
  const location = useLocation();

  useEffect(() => {
    if (subGroup.items.some(item => location.pathname.startsWith(item.path))) {
      setIsOpen(true);
    }
  }, [location.pathname, subGroup.items]);

  return (
    <div className="mb-0.5">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between px-3 py-1.5 text-xs font-semibold text-textMuted uppercase tracking-wider hover:text-textDark transition-colors rounded-md hover:bg-bgLight/60"
      >
        <span>{subGroup.label}</span>
        <ChevronRight size={12} className={`transition-transform ${isOpen ? 'rotate-90' : ''}`} />
      </button>
      {isOpen && <NavItemList items={subGroup.items} indent />}
    </div>
  );
};

// Collapsible top-level nav group
const NavGroupComponent: React.FC<{ group: NavGroup }> = ({ group }) => {
  const [isOpen, setIsOpen] = useState(group.defaultOpen ?? false);
  const location = useLocation();

  useEffect(() => {
    const allItems = group.items ?? group.subGroups?.flatMap(sg => sg.items) ?? [];
    if (allItems.some(item => location.pathname.startsWith(item.path))) {
      setIsOpen(true);
    }
  }, [location.pathname, group.items, group.subGroups]);

  return (
    <div className="mb-1">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between px-3 py-2 text-xs font-bold text-textDark uppercase tracking-wider hover:text-primary transition-colors rounded-md hover:bg-bgLight"
      >
        <span>{group.label}</span>
        <ChevronRight size={14} className={`transition-transform ${isOpen ? 'rotate-90' : ''}`} />
      </button>

      {isOpen && (
        <div className="mt-1 mb-2">
          {group.subGroups ? (
            <div className="pl-2 border-l-2 border-borderColor ml-3 space-y-0.5">
              {group.subGroups.map((sg, i) => (
                <NavSubGroupComponent key={i} subGroup={sg} />
              ))}
            </div>
          ) : (
            <NavItemList items={group.items ?? []} />
          )}
        </div>
      )}
    </div>
  );
};

// User Dropdown Component
const UserDropdown: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  // Load user data on mount
  useEffect(() => {
    const authUser = getAuthUser();
    setUser(authUser);
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    // Clear auth data
    clearAuthToken();
    clearAuthUser();
    localStorage.removeItem('user_type');
    clearKalamelaSeason();
    navigate('/');
    setIsOpen(false);
  };

  // Get display name from user data
  const getDisplayName = () => {
    if (!user) return 'User';
    if (user.first_name || user.last_name) {
      return `${user.first_name || ''} ${user.last_name || ''}`.trim();
    }
    return user.username || 'User';
  };

  // Get initials for avatar
  const getInitials = () => {
    const name = getDisplayName();
    const parts = name.split(' ').filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  // Get user email
  const getUserEmail = () => {
    return user?.email || '';
  };

  const isBloodBankUser = localStorage.getItem('user_type') === '4';

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-bgLight transition-colors focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
        aria-expanded={isOpen}
        aria-haspopup="true"
        aria-label="User menu"
      >
        <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-medium text-sm">
          {getInitials()}
        </div>
        <span className="text-sm font-medium text-textDark hidden md:block">{getDisplayName()}</span>
        <ChevronDown className={`w-4 h-4 text-textMuted transition-transform hidden md:block ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-56 bg-white rounded-md shadow-lg border border-borderColor py-1 z-50 animate-fade-in">
          {/* User Info */}
          <div className="px-4 py-3 border-b border-borderColor">
            <p className="text-sm font-medium text-textDark">{getDisplayName()}</p>
            <p className="text-xs text-textMuted">{getUserEmail()}</p>
          </div>

          {/* Menu Items */}
          {!isBloodBankUser && (
            <div className="py-1">
              <button
                onClick={() => { navigate('/admin/settings'); setIsOpen(false); }}
                className="w-full flex items-center px-4 py-2 text-sm text-textMuted hover:bg-bgLight hover:text-textDark transition-colors"
              >
                <User className="w-4 h-4 mr-3" />
                My Profile
              </button>
              <button
                onClick={() => { navigate('/admin/settings'); setIsOpen(false); }}
                className="w-full flex items-center px-4 py-2 text-sm text-textMuted hover:bg-bgLight hover:text-textDark transition-colors"
              >
                <Settings className="w-4 h-4 mr-3" />
                Settings
              </button>
            </div>
          )}

          {/* Logout */}
          <div className={`${isBloodBankUser ? '' : 'border-t border-borderColor'} py-1`}>
            <button
              onClick={handleLogout}
              className="w-full flex items-center px-4 py-2 text-sm text-danger hover:bg-red-50 transition-colors"
            >
              <LogOut className="w-4 h-4 mr-3" />
              Sign Out
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export const Layout: React.FC<LayoutProps> = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const seasonId = useSyncExternalStore(subscribeKalamelaSeason, getKalamelaSeasonId, () => null);
  const onKalamelaStaff = isKalamelaStaffPath(location.pathname);
  
  // Get current user role and filter navigation groups
  const userRole = getUserRole();
  const { data: applicationForm } = useApplicationForm(userRole === 'unit');
  const showChangeRequests = applicationForm
    ? canAccessUnitChangeRequests(applicationForm)
    : false;

  const filteredNavGroups = NAV_GROUPS.filter(group => 
    !group.roles || group.roles.includes(userRole)
  ).map((group) => {
    if (group.label !== 'Unit Registration' || !group.items) {
      return group;
    }

    return {
      ...group,
      items: group.items.filter((item) => {
        if (item.path !== '/unit/my-requests' && item.path !== '/unit/change-request') {
          return true;
        }
        return showChangeRequests;
      }),
    };
  });

  // Close sidebar on route change on mobile
  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  // Prevent body scroll when mobile sidebar is open
  useEffect(() => {
    if (sidebarOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [sidebarOpen]);

  return (
    <div className="min-h-screen bg-bgLight flex flex-col print:block print:h-auto print:overflow-visible">
      {/* Navbar */}
      <nav className="no-print bg-white border-b border-borderColor sticky top-0 z-30 h-16">
        <div className="max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8 h-full">
          <div className="flex justify-between items-center h-full">
            <div className="flex items-center">
              <button
                type="button"
                className="lg:hidden p-2 rounded-md text-textMuted hover:text-textDark hover:bg-bgLight focus:outline-none focus:ring-2 focus:ring-primary transition-colors"
                onClick={() => setSidebarOpen(!sidebarOpen)}
                aria-label={sidebarOpen ? 'Close menu' : 'Open menu'}
                aria-expanded={sidebarOpen}
              >
                {sidebarOpen ? <X size={24} /> : <Menu size={24} />}
              </button>
              <div className="flex-shrink-0 flex items-center ml-4 lg:ml-0">
                <div className="h-8 w-8 bg-primary rounded-md flex items-center justify-center text-white font-bold mr-2">
                  K
                </div>
                <span className="font-bold text-lg text-textDark hidden sm:block">{APP_NAME}</span>
              </div>
            </div>
            
            <div className="flex items-center gap-2 sm:gap-4">
              {/* Notifications — hidden for blood bank-only users */}
              {userRole !== 'bloodbank' && (
                <button 
                  className="p-2 rounded-full text-textMuted hover:text-primary hover:bg-bgLight relative transition-colors focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
                  aria-label="Notifications"
                >
                  <Bell size={20} />
                  <span className="absolute top-1.5 right-1.5 block h-2 w-2 rounded-full bg-danger ring-2 ring-white" />
                </button>
              )}

              {/* User Dropdown */}
              <UserDropdown />
            </div>
          </div>
        </div>
      </nav>

      <div className="flex flex-1 overflow-hidden print:block print:h-auto print:overflow-visible">
        {/* Sidebar */}
        <aside
          className={`no-print
            fixed inset-y-0 left-0 z-20 w-64 bg-white border-r border-borderColor transform transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:inset-0
            ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
          `}
          aria-label="Sidebar navigation"
        >
          <div className="h-full flex flex-col justify-between pt-16 lg:pt-6 pb-6">
            <nav className="px-4 overflow-y-auto flex-1" role="navigation">
              <div className="space-y-1 py-2">
                {filteredNavGroups.map((group, index) => (
                  <NavGroupComponent key={index} group={group} />
                ))}
              </div>
            </nav>
            
            <div className="px-4 mt-auto border-t border-borderColor pt-4">
               <NavLink
                  to="/"
                  className="group flex items-center px-3 py-2.5 text-sm font-medium rounded-md text-danger hover:bg-red-50 transition-colors"
                >
                  <LogOut size={18} className="mr-3 text-danger" />
                  Sign Out
                </NavLink>
            </div>
          </div>
        </aside>

        {/* Mobile Overlay */}
        {sidebarOpen && (
          <div 
            className="no-print fixed inset-0 z-10 bg-black/35 backdrop-blur lg:hidden transition-opacity"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
        )}

        {/* Main Content */}
        <main className="flex-1 overflow-auto bg-bgLight focus:outline-none print:overflow-visible print:h-auto" tabIndex={-1}>
          <div className="max-w-[1200px] mx-auto p-4 sm:p-6 lg:p-8 print:max-w-none print:p-0">
            {userRole === 'unit' && <div className="no-print"><UnitRemovedMembersNotice /></div>}
            {onKalamelaStaff && <div className="no-print"><KalamelaSeasonBar /></div>}
            <div key={onKalamelaStaff ? `kalamela-${seasonId ?? 'active'}` : 'app'}>
              {children}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export const AuthLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <div className="min-h-screen bg-bgLight flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
         <div className="h-12 w-12 bg-primary rounded-md mx-auto flex items-center justify-center text-white font-bold text-2xl mb-4">
            K
         </div>
        <h2 className="text-3xl font-extrabold text-textDark tracking-tight">{APP_NAME}</h2>
        <p className="mt-2 text-sm text-textMuted">
          Official Event Management Portal
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow-sm sm:rounded-lg sm:px-10 border border-borderColor">
          {children}
        </div>
      </div>
    </div>
  );
};
