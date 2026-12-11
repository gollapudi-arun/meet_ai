import type { SourceType } from '../types/meeting.ts';

export interface SampleMeetingPreset {
  id: string;
  label: string;
  title: string;
  meetingDate: string;
  timezone: string;
  participants: string;
  sourceType: SourceType;
  transcript: string;
}

export const SAMPLE_MEETING_PRESETS: SampleMeetingPreset[] = [
  {
    id: 'client-delivery-sync',
    label: 'Client Onboarding & Revised Quote',
    title: 'Northstar Retail — Q1 Onboarding & Scope Sync',
    meetingDate: '2026-12-10',
    timezone: 'Asia/Kolkata',
    participants:
      'Ananya Rao <ananya@cadenceops.in>\nRohan Mehta <rohan@cadenceops.in>\nPriya Nair\nDavid Chen <dchen@northstarretail.com>',
    sourceType: 'text_transcript',
    transcript: `Ananya Rao: Thanks everyone for joining. Let's align on the Northstar Retail rollout before end of week. David, we reviewed the warehouse integration feedback you sent yesterday.
David Chen: Great. Main concern on our side is the revised pricing for the extra two POS terminals and getting the staging credentials before next Tuesday.
Rohan Mehta: Agreed—we will drop the one-time setup fee for those two terminals and keep the monthly rate unchanged. I'll send the revised quote to David by tomorrow EOD.
Ananya Rao: Perfect, let's lock that decision in: setup fee waived for the two additional POS terminals. Priya, where are we on the staging API keys?
Priya Nair: Blocked right now because the vendor sandbox ticket hasn't been approved yet. I'll follow up with their support lead today and flag it on the project tracker.
Rohan Mehta: Once Priya clears the sandbox block, someone needs to run the smoke test on the inventory webhook, maybe Ananya or Priya—let's decide once the key arrives.
Ananya Rao: Also, let's schedule a staging walkthrough demo with David next Tuesday at 11:00 AM for 45 minutes. I'll also send an internal recap email to our delivery team tonight so everyone knows the new dates.
David Chen: Sounds good. By the way, maybe we could also explore adding loyalty card sync in Phase 2 sometime in January, no rush on that yet.
Ananya Rao: Noted—we won't commit to Phase 2 yet, let's keep it as an open question for January. Also, please draft a vendor escalation email to PayGrid support asking for urgent sandbox approval; I don't have their support email on hand right now, so leave the recipient blank for me to fill in.`,
  },
  {
    id: 'ops-weekly-standup',
    label: 'Weekly Operations & Fulfillment Standup',
    title: 'Weekly Ops & Packaging Fulfillment Review',
    meetingDate: '2026-12-10',
    timezone: 'America/New_York',
    participants:
      'Marcus Vance <marcus@vervegoods.com>\nElena Rostova <elena@vervegoods.com>\nSamir Patel <samir@vervegoods.com>',
    sourceType: 'audio_transcript',
    transcript: `Marcus Vance: Morning team. Uh, quick check on the holiday packaging shipment. Um, Samir, did the corrugated boxes clear customs?
Samir Patel: Yeah, uh, batch 402 cleared yesterday, but the custom tape roll order is delayed by three days because of a print plate mismatch. That blocks our Monday fulfillment run.
Elena Rostova: Okay, let's mark the custom tape order as Blocked on the tracker. I'll call Apex Print this afternoon and get a firm revised ship date by end of week.
Marcus Vance: Great. Also, we agreed last week to switch courier pickups to 4 PM daily starting Monday. Elena, can you send a quick confirmation note to our regional logistics rep?
Elena Rostova: Will do, I'll draft that email right after this call, though I'll need Samir to double-check their rep's email address first.
Samir Patel: I'll send you the rep's contact info in Slack by 2 PM today. Wait—should we also hire two temp packers for next week?
Marcus Vance: Let's see how Friday's order volume looks first before committing to temp hires. Let's do a 30-minute capacity check-in this Friday—no set time yet, let's keep the slot open and confirm tomorrow.
Elena Rostova: Sounds good. Oh, and Samir, update the Q4 SKU sheet with the new box dimensions ASAP.`,
  },
];
