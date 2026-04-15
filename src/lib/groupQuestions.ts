// "Most likely to..." / "Who in this group would..." prompts for the
// new Friend Group mode (4–8 solo players). Distinct from the classic
// A/B questions: each player submits a free-text answer (usually a
// player's name), then the group votes on attribution.
//
// Format: free-text. Players may pick from the group roster shown in
// the UI, but the field is open so creative answers ("the group cat")
// are allowed.

export interface GroupQuestion {
  id: number;
  topic: "friendship";
  format: "group";
  prompt: string;
}

export const groupQuestions: GroupQuestion[] = [
  { id: 1001, topic: "friendship", format: "group", prompt: "Who in this group is most likely to start a band?" },
  { id: 1002, topic: "friendship", format: "group", prompt: "Who would survive the longest in a zombie apocalypse?" },
  { id: 1003, topic: "friendship", format: "group", prompt: "Who is most likely to become famous?" },
  { id: 1004, topic: "friendship", format: "group", prompt: "Who would forget their own birthday?" },
  { id: 1005, topic: "friendship", format: "group", prompt: "Who is the worst at keeping secrets?" },
  { id: 1006, topic: "friendship", format: "group", prompt: "Who would win in a dance battle?" },
  { id: 1007, topic: "friendship", format: "group", prompt: "Who is most likely to move abroad?" },
  { id: 1008, topic: "friendship", format: "group", prompt: "Who has the wildest browser history?" },
  { id: 1009, topic: "friendship", format: "group", prompt: "Who would accidentally start a cult?" },
  { id: 1010, topic: "friendship", format: "group", prompt: "Who is the group's unofficial therapist?" },
  { id: 1011, topic: "friendship", format: "group", prompt: "Who would spend their last $20 on coffee?" },
  { id: 1012, topic: "friendship", format: "group", prompt: "Who is most likely to ghost the chat for a week?" },
  { id: 1013, topic: "friendship", format: "group", prompt: "Who would adopt the most pets?" },
  { id: 1014, topic: "friendship", format: "group", prompt: "Who is the best at giving advice?" },
  { id: 1015, topic: "friendship", format: "group", prompt: "Who would fail a basic survival show?" },
  { id: 1016, topic: "friendship", format: "group", prompt: "Who is most likely to be late to their own wedding?" },
  { id: 1017, topic: "friendship", format: "group", prompt: "Who would absolutely thrive on reality TV?" },
  { id: 1018, topic: "friendship", format: "group", prompt: "Who has the most chaotic camera roll?" },
  { id: 1019, topic: "friendship", format: "group", prompt: "Who is most likely to start crying at a Pixar movie?" },
  { id: 1020, topic: "friendship", format: "group", prompt: "Who would forget to RSVP and still show up?" },
  { id: 1021, topic: "friendship", format: "group", prompt: "Who is the most overdramatic about minor inconveniences?" },
  { id: 1022, topic: "friendship", format: "group", prompt: "Who would be the worst roommate?" },
  { id: 1023, topic: "friendship", format: "group", prompt: "Who is most likely to win a million dollars and lose it in a week?" },
  { id: 1024, topic: "friendship", format: "group", prompt: "Who has the most embarrassing karaoke song?" },
  { id: 1025, topic: "friendship", format: "group", prompt: "Who would survive a week without their phone?" },
  { id: 1026, topic: "friendship", format: "group", prompt: "Who is most likely to fall asleep at a party?" },
  { id: 1027, topic: "friendship", format: "group", prompt: "Who would write a tell-all memoir about this group?" },
  { id: 1028, topic: "friendship", format: "group", prompt: "Who is most likely to peak in old age?" },
  { id: 1029, topic: "friendship", format: "group", prompt: "Who would befriend a stranger in line at a coffee shop?" },
  { id: 1030, topic: "friendship", format: "group", prompt: "Who is most likely to send a text to the wrong person?" },
];

export function pickGroupQuestions(count: number, excludeIds: number[] = []): GroupQuestion[] {
  const excluded = new Set(excludeIds);
  let pool = groupQuestions.filter((q) => !excluded.has(q.id));
  if (pool.length < count) pool = groupQuestions;
  return [...pool].sort(() => Math.random() - 0.5).slice(0, count);
}
