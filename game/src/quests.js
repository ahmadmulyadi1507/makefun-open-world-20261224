// quests.js — the courier's chain of five tasks across Kasemen Vale.
// Each stage names who to find, where the route marker points, and
// the words spoken when the courier arrives.

export const QUESTS = [
  {
    id: "parcel-pickup",
    title: "Task 1 · The Market Parcel",
    objective: "Talk to Sari at Pasar Ikan and collect the parcel.",
    target: { x: 1040, y: 905, label: "Sari · Pasar Ikan" },
    talkTo: "sari",
    dialog: [
      ["Sari", "Ah, the sunset courier! Right on time, as always."],
      ["Sari", "This parcel of dried fish and spices goes to Bimo, the harbour master at Pelabuhan Karang."],
      ["Sari", "Walk the coastal road west, or borrow a motorbike. Press E beside one to ride."],
      ["You", "Parcel received. To the harbour, then."],
    ],
  },
  {
    id: "parcel-deliver",
    title: "Task 2 · To the Harbour",
    objective: "Deliver Sari's parcel to Bimo at Pelabuhan Karang.",
    target: { x: 700, y: 990, label: "Bimo · Pelabuhan Karang" },
    talkTo: "bimo",
    dialog: [
      ["Bimo", "Sari's parcel! The boats will eat well tonight. Thank you, courier."],
      ["Bimo", "While you are by the sea — Sari strings shell necklaces for the market."],
      ["Bimo", "Gather 5 shells from the wet sand along the beach. They glint pink in the light."],
      ["You", "Five shells from the shoreline. On my way."],
    ],
  },
  {
    id: "shells",
    title: "Task 3 · Five Shells",
    objective: "Collect 5 shells on the beach, then return to Sari.",
    target: { x: 520, y: 1300, label: "The beach" },
    collect: { kind: "shell", count: 5 },
    talkTo: "sari",
    dialog: [
      ["Sari", "Five perfect shells! The necklace will sell before the lamps are lit."],
      ["Sari", "One more kindness: Rahma, the elder of Kampung Nelayan, has a cough."],
      ["Sari", "Take her this medicine. South along the coast, then east into the village."],
      ["You", "Medicine for Rahma. I will ride if I can."],
    ],
  },
  {
    id: "medicine",
    title: "Task 4 · Medicine for Rahma",
    objective: "Carry the medicine south to Rahma in Kampung Nelayan.",
    target: { x: 900, y: 1925, label: "Rahma · Kampung Nelayan" },
    talkTo: "rahma",
    dialog: [
      ["Rahma", "Medicine, and from Sari's own hands. The village thanks you, child."],
      ["Rahma", "Now the last task, and it cannot wait for morning."],
      ["Rahma", "This letter must reach Darto at Menara Pesisir before the sun touches the sea."],
      ["Rahma", "Take a motorbike and ride the coastal road north. Follow the dashed route!"],
      ["You", "Before sunset, to the lighthouse. Hold on, letter."],
    ],
  },
  {
    id: "letter",
    title: "Task 5 · Letter Before Sunset",
    objective: "Ride to Darto at Menara Pesisir before the timer runs out!",
    target: { x: 660, y: 470, label: "Darto · Menara Pesisir" },
    talkTo: "darto",
    timed: 210,
    dialog: [
      ["Darto", "Rahma's letter, with the sun still above the water. Remarkable riding!"],
      ["Darto", "Tonight the lamp will turn for every boat in the vale — and for one courier."],
      ["You", "Five tasks, one sunset. Kasemen Vale is delivered."],
    ],
  },
];

export function questAt(stage) {
  return QUESTS[stage] || null;
}

// Where the route marker should point right now. During the shell
// hunt it points at the nearest uncollected shell once five are not
// yet gathered, then back to Sari.
export function questTarget(stage, state) {
  const q = questAt(stage);
  if (!q) return null;
  if (q.collect && state.shellsHeld < q.collect.count) {
    let best = null;
    let bd = Infinity;
    for (const s of state.shells) {
      if (s.taken) continue;
      const d = Math.hypot(s.x - state.player.x, s.y - state.player.y);
      if (d < bd) { bd = d; best = s; }
    }
    if (best) return { x: best.x, y: best.y, label: "A shell on the beach" };
  }
  if (q.collect && state.shellsHeld >= q.collect.count) {
    return { x: 1040, y: 905, label: "Sari · Pasar Ikan" };
  }
  return q.target;
}

export function objectiveText(stage, state) {
  const q = questAt(stage);
  if (!q) return "All tasks complete. The vale is yours to wander.";
  if (q.collect && state.shellsHeld < q.collect.count) {
    return `Collect shells on the beach: ${state.shellsHeld} / ${q.collect.count}`;
  }
  if (q.collect) return "Return the 5 shells to Sari at Pasar Ikan.";
  return q.objective;
}
