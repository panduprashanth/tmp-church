import React, { useState } from 'react';
import { Calendar, MapPin, Clock, Users, Check, Plus, Filter, UserCheck, Sparkles, Trash2, X } from 'lucide-react';
import { ChurchEvent, User } from '../../types';
import { StorageService } from '../../services/storage';

interface EventsViewProps {
  events: ChurchEvent[];
  currentUser: User | null;
  onRefresh: () => void;
  onOpenCreateEvent?: () => void;
}

export const EventsView: React.FC<EventsViewProps> = ({
  events,
  currentUser,
  onRefresh,
  onOpenCreateEvent,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [activeTab, setActiveTab] = useState<'upcoming' | 'my_rsvps'>('upcoming');

  // Inline Create Event Modal for Pastor / Admin
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [eventTime, setEventTime] = useState('10:00 AM');
  const [location, setLocation] = useState('Main Sanctuary');
  const [category, setCategory] = useState<'Worship' | 'Youth' | 'Community' | 'Conference' | 'Bible Study'>('Worship');
  const [speaker, setSpeaker] = useState('Pastor Naresh Koluguri');

  const categories = ['All', 'Worship', 'Youth', 'Community', 'Conference', 'Bible Study'];

  const handleToggleRSVP = (eventId: string) => {
    if (!currentUser) return;
    StorageService.toggleEventRSVP(eventId, currentUser.id);
    onRefresh();
  };

  const handleCreateEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !eventDate) return;

    StorageService.addEvent({
      id: `evt_${Date.now()}`,
      title,
      description,
      date: eventDate,
      time: eventTime,
      location,
      category,
      imageUrl: 'https://images.unsplash.com/photo-1438232992991-995b7058bbb3?auto=format&fit=crop&q=80&w=800',
      registeredUserIds: [],
      capacity: 250,
      speaker: speaker || undefined,
    });

    setTitle('');
    setDescription('');
    setEventDate('');
    setIsCreateOpen(false);
    onRefresh();
  };

  const handleDeleteEvent = (eventId: string) => {
    StorageService.deleteEvent(eventId);
    onRefresh();
  };

  const filteredEvents = events.filter((evt) => {
    const matchesCategory = selectedCategory === 'All' || evt.category === selectedCategory;
    if (activeTab === 'my_rsvps') {
      return matchesCategory && evt.registeredUserIds.includes(currentUser?.id || '');
    }
    return matchesCategory;
  });

  const isAdminOrPastor = currentUser?.role === 'admin' || currentUser?.role === 'pastor';

  return (
    <div className="w-full px-3 py-3.5 space-y-3.5 text-slate-100 pb-24 overflow-x-hidden">
      {/* Header Banner */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Calendar className="w-5 h-5 text-amber-400" />
            Church Event Calendar
          </h2>
          <p className="text-xs text-slate-400">Discover & register for upcoming church gatherings</p>
        </div>

        {isAdminOrPastor && (
          <button
            onClick={() => setIsCreateOpen(true)}
            className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-bold text-xs flex items-center gap-1 shadow-md"
            id="btn-create-event-header"
          >
            <Plus className="w-4 h-4" />
            Add Event
          </button>
        )}
      </div>

      {/* Create Event Modal */}
      {isCreateOpen && (
        <form onSubmit={handleCreateEvent} className="p-4 rounded-3xl bg-slate-900 border border-amber-500/50 shadow-2xl space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <h3 className="font-bold text-sm text-amber-300 flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-amber-400" />
              Publish New Church Event
            </h3>
            <button
              type="button"
              onClick={() => setIsCreateOpen(false)}
              className="p-1 rounded-full text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-2 text-xs">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Event Title</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Annual Miracle Revival Night"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as any)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-2 py-2 text-white"
                >
                  <option value="Worship">Worship</option>
                  <option value="Youth">Youth</option>
                  <option value="Community">Community</option>
                  <option value="Conference">Conference</option>
                  <option value="Bible Study">Bible Study</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Speaker</label>
                <input
                  type="text"
                  value={speaker}
                  onChange={(e) => setSpeaker(e.target.value)}
                  placeholder="e.g. Pastor Naresh Koluguri"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Date</label>
                <input
                  type="date"
                  required
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Time</label>
                <input
                  type="text"
                  value={eventTime}
                  onChange={(e) => setEventTime(e.target.value)}
                  placeholder="e.g. 10:00 AM - 1:00 PM"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Location</label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Main Sanctuary / Online Stream"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Description</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={2}
                placeholder="Event details, schedule, requirements..."
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
              ></textarea>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsCreateOpen(false)}
              className="px-3 py-1.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold shadow-md"
            >
              Publish Event
            </button>
          </div>
        </form>
      )}

      {/* Navigation Tabs */}
      <div className="flex rounded-2xl bg-slate-900 border border-slate-800 p-1 text-xs font-semibold">
        <button
          onClick={() => setActiveTab('upcoming')}
          className={`flex-1 py-2 rounded-xl transition-all ${
            activeTab === 'upcoming' ? 'bg-amber-500 text-slate-950 font-bold shadow' : 'text-slate-400 hover:text-white'
          }`}
        >
          All Upcoming Events
        </button>
        <button
          onClick={() => setActiveTab('my_rsvps')}
          className={`flex-1 py-2 rounded-xl transition-all ${
            activeTab === 'my_rsvps' ? 'bg-amber-500 text-slate-950 font-bold shadow' : 'text-slate-400 hover:text-white'
          }`}
        >
          My Registrations
        </button>
      </div>

      {/* Category Pills */}
      <div className="w-full max-w-full overflow-x-auto scrollbar-none py-1 px-1">
        <div className="flex items-center gap-1.5 min-w-max flex-nowrap px-1">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-colors shrink-0 flex-shrink-0 ${
                selectedCategory === cat
                  ? 'bg-amber-500 text-slate-950 font-bold shadow-sm'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Events List */}
      <div className="space-y-4">
        {filteredEvents.length === 0 ? (
          <div className="text-center py-12 text-slate-500 text-xs">
            No events found for this filter.
          </div>
        ) : (
          filteredEvents.map((evt) => {
            const isRegistered = evt.registeredUserIds.includes(currentUser?.id || '');

            return (
              <div
                key={evt.id}
                className="rounded-3xl glass-card border border-amber-500/30 hover:border-amber-400/80 transition-all shadow-2xl overflow-hidden backdrop-blur-md transform hover:-translate-y-0.5"
              >
                {/* Event Cover Image */}
                <div className="relative h-40 w-full bg-slate-950">
                  <img
                    src={evt.imageUrl}
                    alt={evt.title}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-slate-950/80 backdrop-blur-md border border-amber-500/30 text-amber-300 text-[10px] font-bold uppercase tracking-wider">
                    {evt.category}
                  </div>

                  {isRegistered && (
                    <div className="absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-emerald-500 text-slate-950 text-[10px] font-extrabold flex items-center gap-1 shadow-lg">
                      <UserCheck className="w-3.5 h-3.5" />
                      REGISTERED
                    </div>
                  )}
                </div>

                {/* Event Details Body */}
                <div className="p-4 space-y-3">
                  <div>
                    <h3 className="font-bold text-base text-white">{evt.title}</h3>
                    <p className="text-xs text-slate-300 mt-1 leading-relaxed">{evt.description}</p>
                  </div>

                  <div className="space-y-1.5 text-xs text-slate-300 pt-2 border-t border-slate-800">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span>{evt.date} • {evt.time}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                      <span className="truncate">{evt.location}</span>
                    </div>

                    {evt.speaker && (
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                        <span>Featured Speaker: {evt.speaker}</span>
                      </div>
                    )}

                    <div className="flex items-center gap-2">
                      <Users className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                      <span>{evt.registeredUserIds.length} / {evt.capacity || 200} Members Attending</span>
                    </div>
                  </div>

                  {/* Action RSVP Button */}
                  <div className="pt-2 flex items-center gap-2">
                    <button
                      onClick={() => handleToggleRSVP(evt.id)}
                      className={`flex-1 py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all shadow-md ${
                        isRegistered
                          ? 'bg-slate-800 text-rose-400 hover:bg-slate-700 border border-slate-700'
                          : 'bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950'
                      }`}
                      id={`btn-rsvp-${evt.id}`}
                    >
                      {isRegistered ? (
                        <>Cancel Registration</>
                      ) : (
                        <>Register for Event</>
                      )}
                    </button>

                    {isAdminOrPastor && (
                      <button
                        onClick={() => handleDeleteEvent(evt.id)}
                        className="p-2.5 rounded-xl bg-slate-800 hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 border border-slate-700 transition-colors"
                        title="Delete Event"
                        id={`btn-delete-event-${evt.id}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
