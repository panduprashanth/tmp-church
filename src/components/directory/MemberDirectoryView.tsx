import React, { useState } from 'react';
import { Users, Search, Phone, Mail, MessageSquare, Shield, Building2, UserPlus, X, Check, Calendar, UserCheck, ChevronRight, Lock, HeartHandshake } from 'lucide-react';
import { User, MinistryDepartment, UserRole } from '../../types';
import { StorageService } from '../../services/storage';
import { PASTOR_IMAGE } from '../../assets/images';

interface MemberDirectoryViewProps {
  users: User[];
  currentUser: User | null;
  onRefresh: () => void;
  onChangeTab?: (tab: any) => void;
  onOpenAuth?: (msg?: string) => void;
}

export const MemberDirectoryView: React.FC<MemberDirectoryViewProps> = ({
  users,
  currentUser,
  onRefresh,
  onChangeTab,
  onOpenAuth,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDept, setSelectedDept] = useState<string>('All');
  const [selectedMemberModal, setSelectedMemberModal] = useState<User | null>(null);
  const [isAddUserOpen, setIsAddUserOpen] = useState(false);

  // New User Form State
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newRole, setNewRole] = useState<UserRole>('member');
  const [newDept, setNewDept] = useState<MinistryDepartment>('General');

  const isAdminOrPastor = currentUser?.role === 'admin' || currentUser?.role === 'pastor';

  const departments: (MinistryDepartment | 'All')[] = [
    'All',
    'Pastoral Care',
    'Worship & Choir',
    'Youth & Children',
    'Media & Tech',
    'Intercessory Prayer',
    'Hospitality & Ushering',
    'Community Outreach',
  ];

  const filteredUsers = users.filter((u) => {
    const matchesSearch =
      u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (u.phone && u.phone.includes(searchTerm)) ||
      (u.department && u.department.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesDept = selectedDept === 'All' || u.department === selectedDept;

    return matchesSearch && matchesDept;
  });

  const handleDepartmentChange = (userId: string, dept: MinistryDepartment) => {
    StorageService.updateUserDepartment(userId, dept);
    onRefresh();
  };

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName || !newEmail) return;

    const newUser: User = {
      id: `usr_${Date.now()}`,
      name: newName,
      email: newEmail,
      role: newRole,
      phone: newPhone || '+1 (555) 010-0000',
      department: newDept,
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=300',
      joinedDate: new Date().toISOString().split('T')[0],
    };

    StorageService.addUser(newUser);
    setNewName('');
    setNewEmail('');
    setNewPhone('');
    setIsAddUserOpen(false);
    onRefresh();
  };

  return (
    <div className="w-full px-3 py-3.5 space-y-3.5 animate-fade-in text-slate-100 pb-24 overflow-x-hidden">
      {/* Header Banner */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Users className="w-5 h-5 text-amber-400" />
            Church Member Directory
          </h2>
          <p className="text-xs text-slate-400">Connect with ministers, department leaders, & church family</p>
        </div>

        {isAdminOrPastor && (
          <button
            onClick={() => setIsAddUserOpen(true)}
            className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-bold text-xs flex items-center gap-1 shadow-md"
            id="btn-add-member-dir"
          >
            <UserPlus className="w-4 h-4" />
            Add Member
          </button>
        )}
      </div>

      {/* Unauthenticated Sign-In Banner */}
      {!currentUser && (
        <div className="p-5 rounded-3xl bg-slate-900 border-2 border-amber-500/40 text-center space-y-3 shadow-2xl my-2">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-500/40 text-amber-400 flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-black text-white">Please sign in to access member resources.</h3>
            <p className="text-xs text-slate-300 leading-relaxed max-w-sm mx-auto">
              The Member Directory is available to logged-in church members to connect with leaders and ministers. Sign in with your Google account to access member resources.
            </p>
          </div>
          {onOpenAuth && (
            <button
              onClick={() => onOpenAuth("Please sign in to access member resources.")}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:from-amber-300 hover:to-amber-500 text-slate-950 font-black text-xs inline-flex items-center gap-2 shadow-lg shadow-amber-500/20 transition-all"
              id="btn-dir-signin-prompt"
            >
              <Users className="w-4 h-4" />
              <span>Sign In with Google</span>
            </button>
          )}
        </div>
      )}

      {/* Pastoral Leadership Spotlight Card */}
      <div className="p-4 rounded-3xl bg-gradient-to-r from-purple-950 via-slate-900 to-amber-950 border border-amber-500/40 shadow-xl flex items-center justify-between gap-4">
        <div className="flex items-center space-x-3.5 min-w-0">
          <div className="relative shrink-0">
            <img
              src={PASTOR_IMAGE}
              alt="Pastor Naresh Koluguri Official HD Portrait"
              className="w-14 h-14 rounded-full object-cover object-top border-2 border-amber-400 shadow-xl contrast-[1.03]"
              loading="eager"
              referrerPolicy="no-referrer"
            />
            <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-amber-500 text-slate-950 font-extrabold text-[9px] flex items-center justify-center border border-slate-900">
              ✓
            </span>
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h3 className="font-extrabold text-sm text-white truncate">Pastor Naresh Koluguri</h3>
              <span className="text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/40">
                Founder
              </span>
            </div>
            <p className="text-xs text-amber-200/90 font-medium truncate mt-0.5">Spiritual Leader & Founder</p>
          </div>
        </div>

        {onChangeTab && (
          <button
            onClick={() => onChangeTab('pastor')}
            className="px-3.5 py-2 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold flex items-center gap-1 shrink-0 shadow-lg transition-transform transform active:scale-95"
            id="btn-dir-view-pastor-profile"
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span className="hidden xs:inline">View Profile</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Search Bar & Department Filter */}
      <div className="space-y-2.5">
        <div className="relative">
          <Search className="absolute left-3.5 top-2.5 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by name, phone, email, or department..."
            className="w-full bg-slate-900 border border-slate-800 rounded-2xl pl-10 pr-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-500 shadow-inner"
            id="input-search-members"
          />
        </div>

        {/* Department Chips */}
        <div className="w-full max-w-full overflow-x-auto scrollbar-none py-0.5">
          <div className="flex items-center gap-1.5 min-w-max">
            {departments.map((dept) => (
              <button
                key={dept}
                onClick={() => setSelectedDept(dept)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border shrink-0 ${
                  selectedDept === dept
                    ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-md font-bold'
                    : 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800'
                }`}
                id={`btn-dept-filter-${dept.replace(/\s+/g, '-').toLowerCase()}`}
              >
                {dept}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Members Cards List */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs text-slate-400 font-bold uppercase tracking-wider">
          <span>{filteredUsers.length} Church Members</span>
          {selectedDept !== 'All' && <span>Filtered: {selectedDept}</span>}
        </div>

        {filteredUsers.length === 0 ? (
          <div className="text-center py-12 bg-slate-900/60 rounded-3xl border border-slate-800 text-slate-500 text-xs">
            No members found matching your search.
          </div>
        ) : (
          filteredUsers.map((member) => (
            <div
              key={member.id}
              className="p-4 rounded-3xl glass-card hover:border-amber-400/80 transition-all shadow-xl space-y-3.5 backdrop-blur-md transform hover:-translate-y-0.5"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center space-x-3">
                  <img
                    src={member.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=300'}
                    alt={member.name}
                    className="w-12 h-12 rounded-2xl object-cover border-2 border-amber-500/30 shrink-0 shadow-sm"
                  />
                  <div>
                    <div className="flex items-center gap-1.5">
                      <h3 className="font-bold text-sm text-white">{member.name}</h3>
                      {member.role === 'admin' && (
                        <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                          Admin
                        </span>
                      )}
                      {member.role === 'pastor' && (
                        <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.2 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30">
                          Pastor
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-amber-300/90 font-medium flex items-center gap-1 mt-0.5">
                      <Building2 className="w-3.5 h-3.5 text-amber-400" />
                      {member.department || 'General Ministry'}
                    </p>

                    <p className="text-[11px] text-slate-400 mt-0.5">{member.email}</p>
                  </div>
                </div>

                <button
                  onClick={() => {
                    if (!currentUser && onOpenAuth) {
                      onOpenAuth("Please sign in to access member resources.");
                    } else {
                      setSelectedMemberModal(member);
                    }
                  }}
                  className="px-2.5 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-xs font-semibold"
                  id={`btn-view-member-${member.id}`}
                >
                  Card
                </button>
              </div>

              {/* Contact Actions Grid */}
              <div className="flex items-center justify-between pt-2.5 border-t border-slate-800 text-xs">
                <div className="flex items-center space-x-2">
                  {member.phone && (
                    <>
                      <a
                        href={`tel:${member.phone}`}
                        className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-emerald-600/30 text-emerald-400 border border-slate-700 flex items-center gap-1.5 font-semibold transition-colors text-[11px]"
                        title="Call Member"
                      >
                        <Phone className="w-3 h-3" />
                        Call
                      </a>
                      <a
                        href={`sms:${member.phone}`}
                        className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-blue-600/30 text-blue-400 border border-slate-700 flex items-center gap-1.5 font-semibold transition-colors text-[11px]"
                        title="SMS Member"
                      >
                        <MessageSquare className="w-3 h-3" />
                        SMS
                      </a>
                    </>
                  )}
                  <a
                    href={`mailto:${member.email}`}
                    className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-amber-600/30 text-amber-300 border border-slate-700 flex items-center gap-1.5 font-semibold transition-colors text-[11px]"
                    title="Email Member"
                  >
                    <Mail className="w-3 h-3" />
                    Email
                  </a>
                </div>

                {isAdminOrPastor && (
                  <select
                    value={member.department || 'General'}
                    onChange={(e) => handleDepartmentChange(member.id, e.target.value as MinistryDepartment)}
                    className="bg-slate-800 border border-slate-700 text-amber-300 text-[10px] font-bold rounded-xl px-2 py-1 focus:outline-none"
                  >
                    {departments.filter(d => d !== 'All').map(d => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Member Profile Detail Modal */}
      {selectedMemberModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-slate-950/80 backdrop-blur-md animate-fade-in">
          <div className="relative w-full max-w-[380px] bg-slate-900 border border-amber-500/30 rounded-3xl p-5 shadow-2xl text-slate-100 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                CHURCH MEMBER PROFILE CARD
              </span>
              <button
                onClick={() => setSelectedMemberModal(null)}
                className="p-1.5 rounded-full bg-slate-800 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="text-center space-y-2">
              <img
                src={selectedMemberModal.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=300'}
                alt={selectedMemberModal.name}
                className="w-20 h-20 rounded-full object-cover border-4 border-amber-500/40 mx-auto shadow-lg"
              />
              <div>
                <h3 className="font-bold text-base text-white">{selectedMemberModal.name}</h3>
                <p className="text-xs text-amber-300 font-semibold">{selectedMemberModal.department || 'General Member'}</p>
                <p className="text-[11px] text-slate-400 uppercase tracking-wider mt-0.5">Role: {selectedMemberModal.role}</p>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-800/80 border border-slate-700/80 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-amber-400" /> Email
                </span>
                <span className="font-semibold text-white">{selectedMemberModal.email}</span>
              </div>
              <div className="flex items-center justify-between pt-1 border-t border-slate-700/60">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-emerald-400" /> Phone
                </span>
                <span className="font-semibold text-white">{selectedMemberModal.phone || 'N/A'}</span>
              </div>
              <div className="flex items-center justify-between pt-1 border-t border-slate-700/60">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-blue-400" /> Joined
                </span>
                <span className="font-semibold text-white">{selectedMemberModal.joinedDate}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <a
                href={`tel:${selectedMemberModal.phone}`}
                className="py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow"
              >
                <Phone className="w-3.5 h-3.5" /> Call Now
              </a>
              <a
                href={`mailto:${selectedMemberModal.email}`}
                className="py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 shadow"
              >
                <Mail className="w-3.5 h-3.5" /> Email
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Add Member Modal */}
      {isAddUserOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-slate-950/80 backdrop-blur-md animate-fade-in">
          <div className="relative w-full max-w-[380px] bg-slate-900 border border-amber-500/30 rounded-3xl p-5 shadow-2xl text-slate-100 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <h3 className="font-bold text-sm text-amber-300">Add New Church Member</h3>
              <button
                onClick={() => setIsAddUserOpen(false)}
                className="p-1.5 rounded-full bg-slate-800 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddMember} className="space-y-3 text-xs">
              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Sister Mary Johnson"
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="mary@tejomahimapratyakshatha.org"
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">Phone Number</label>
                <input
                  type="text"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="+1 (555) 019-9988"
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">Role</label>
                  <select
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value as UserRole)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-2 py-2 text-amber-300 font-bold focus:outline-none"
                  >
                    <option value="member">Member</option>
                    <option value="pastor">Pastor</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">Department</label>
                  <select
                    value={newDept}
                    onChange={(e) => setNewDept(e.target.value as MinistryDepartment)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-2 py-2 text-white focus:outline-none"
                  >
                    {departments.filter(d => d !== 'All').map(d => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-extrabold text-xs shadow-md mt-2"
              >
                Save Member
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
