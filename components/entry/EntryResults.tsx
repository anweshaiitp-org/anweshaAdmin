import React from 'react';
import Badge, { type Tone } from '@/components/ui/Badge';
import Section from '@/components/ui/Section';
import { rows, td, th, thead } from '@/components/ui/styles';
import { count } from '@/lib/format';
import type { EntryResult } from './entryRows';

const login = (item: EntryResult): [string, Tone, string?] =>
  !item.is_new_user ? ['Had an account', 'neutral'] : item.credentials_sent ? ['Login emailed', 'good'] : ['Login not sent', 'bad', 'They can use "Forgot password" on the website'];
const document = (item: EntryResult): [string, Tone] =>
  item.id_upload_requested ? ['ID asked for by email', 'brand']
    : item.id_card_status === 'VERIFIED' ? ['ID verified', 'good']
      : item.id_card_status === 'UPLOADED' ? ['ID waits for a check', 'wait'] : ['ID not asked for', 'neutral'];

export default function EntryResults({ people, eventName }: { people: EntryResult[]; eventName: (id: string) => string }) {
  return (
    <Section title={`Added (${count(people.length)})`} flush>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className={thead}><tr><th className={th}>Person</th><th className={th}>Anwesha ID</th><th className={th}>Event</th><th className={th}>Emails</th></tr></thead>
          <tbody className={rows}>
            {people.map((item, index) => {
              const [loginText, loginTone, tip] = login(item);
              const [idText, idTone] = document(item);
              return (
                <tr key={`${item.user_id}-${index}`}>
                  <td className={td}><span className="font-semibold">{item.full_name}</span><span className="block text-xs text-ink-3">{item.email_id}</span>{item.note && <span className="mt-1 block text-xs text-amber-700 dark:text-amber-300">{item.note}</span>}</td>
                  <td className={`${td} font-mono text-xs`}>{item.anwesha_id}</td>
                  <td className={td}>{item.event_id ? eventName(item.event_id) : 'Account only'}</td>
                  <td className={td}><span className="flex flex-wrap gap-1.5"><Badge tone={loginTone} tip={tip}>{loginText}</Badge>{item.event_id && <Badge tone={idTone}>{idText}</Badge>}</span></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Section>
  );
}
