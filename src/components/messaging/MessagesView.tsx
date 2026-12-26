import React, { useCallback, useEffect, useState } from 'react';
import { Send } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { CustomUser, ROLE_LABELS, UserRole } from '../../types/models';
import { EmptyState, formatDateTime, Modal, SectionHeader } from '../ui/Primitives';

interface EnrichedMessage {
  id: string;
  senderId: string;
  recipientId: string;
  subject: string;
  body: string;
  isRead: boolean;
  createdAt: string;
  sender: CustomUser;
  recipient: CustomUser;
}

interface DirectoryUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export function MessagesView({
  user,
  onToast,
}: {
  user: CustomUser;
  onToast: (type: 'success' | 'error' | 'info', msg: string) => void;
}) {
  const [messages, setMessages] = useState<EnrichedMessage[]>([]);
  const [directory, setDirectory] = useState<DirectoryUser[]>([]);
  const [selected, setSelected] = useState<EnrichedMessage | null>(null);
  const [composeOpen, setComposeOpen] = useState(false);

  const [recipientId, setRecipientId] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');

  const load = useCallback(async () => {
    try {
      const data = await apiRequest<{ messages: EnrichedMessage[]; directory: DirectoryUser[] }>('/api/messages');
      setMessages(data.messages);
      setDirectory(data.directory);
      if (data.messages.length && !selected) setSelected(data.messages[0]);
      if (data.directory.length && !recipientId) setRecipientId(data.directory[0].id);
    } catch (err) {
      onToast('error', (err as Error).message);
    }
  }, [onToast, recipientId, selected]);

  useEffect(() => {
    load();
    const poll = window.setInterval(load, 20000);
    return () => window.clearInterval(poll);
  }, [load]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/messages', {
        method: 'POST',
        body: JSON.stringify({ recipientId, subject, body }),
      });
      onToast('success', 'Message delivered.');
      setComposeOpen(false);
      setSubject('');
      setBody('');
      load();
    } catch (err) {
      onToast('error', (err as Error).message);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Messages"
        description="Direct communication between candidates, recruiters, hiring managers, and career consultants."
        action={
          <button
            onClick={() => setComposeOpen(true)}
            className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-blue-800 inline-flex items-center gap-1.5"
          >
            <Send className="w-3.5 h-3.5" /> New Message
          </button>
        }
      />

      {messages.length === 0 ? (
        <EmptyState
          title="No messages yet"
          description="Send a message to coordinate interview logistics or career consultation notes."
          actionLabel="Compose Message"
          onAction={() => setComposeOpen(true)}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl divide-y divide-slate-100 overflow-hidden">
            {messages.map((m) => {
              const incoming = m.recipientId === user.id;
              const counterparty = incoming ? m.sender : m.recipient;
              return (
                <button
                  key={m.id}
                  onClick={() => setSelected(m)}
                  className={`w-full text-left px-4 py-3.5 transition-colors ${
                    selected?.id === m.id ? 'bg-blue-50/50' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-900 truncate">
                      {incoming ? 'From: ' : 'To: '}
                      {counterparty.firstName} {counterparty.lastName}
                    </span>
                    <span className="text-slate-400 tabular-nums shrink-0 text-[11px]">
                      {new Date(m.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-xs font-medium text-slate-800 truncate mt-1">{m.subject}</p>
                  <p className="text-xs text-slate-500 truncate mt-0.5">{m.body}</p>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 min-h-[280px]">
            {selected ? (
              <div className="space-y-4">
                <div className="pb-4 border-b border-slate-100">
                  <h3 className="text-lg font-semibold text-slate-900 font-display">{selected.subject}</h3>
                  <p className="text-xs text-slate-500 mt-1">
                    {selected.sender.firstName} {selected.sender.lastName} ({selected.sender.email}) → {selected.recipient.firstName} {selected.recipient.lastName} · {formatDateTime(selected.createdAt)}
                  </p>
                </div>
                <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">{selected.body}</p>
                <div className="pt-4 border-t border-slate-100">
                  <button
                    onClick={() => {
                      const targetId = selected.senderId === user.id ? selected.recipientId : selected.senderId;
                      setRecipientId(targetId);
                      setSubject(`Re: ${selected.subject.replace(/^Re:\s*/, '')}`);
                      setComposeOpen(true);
                    }}
                    className="px-4 py-2 text-xs font-medium text-blue-800 border border-blue-200 rounded-lg hover:bg-blue-50"
                  >
                    Reply
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-500">Select a message thread to read.</p>
            )}
          </div>
        </div>
      )}

      <Modal open={composeOpen} onClose={() => setComposeOpen(false)} title="Send Message">
        <form onSubmit={handleSend} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Recipient</label>
            <select value={recipientId} onChange={(e) => setRecipientId(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
              {directory.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({ROLE_LABELS[d.role]})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Subject</label>
            <input required value={subject} onChange={(e) => setSubject(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Message</label>
            <textarea required rows={5} value={body} onChange={(e) => setBody(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setComposeOpen(false)} className="px-4 py-2 text-sm border border-slate-200 rounded-lg">Cancel</button>
            <button type="submit" className="px-5 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-blue-800">Send</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
