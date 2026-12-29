// Fictional scripts for the demo cases.

export type ScriptedWitness = { id: string; name: string; voice: string; text: string };

export const SAMPLE_SCRIPT = {
  title: "The Great Family Road Trip",
  prompt: "Tell everyone what happened on the family road trip.",
  witnesses: [
    {
      id: "mom",
      name: "Mom",
      voice: "aura-2-hera-en",
      text: "Oh, I remember that trip perfectly. It rained the entire week. I mean every single day. We spent that summer at Myrtle Beach. Your father was driving the whole way. He refused to ask anyone for directions, so we were lost for three hours. Then the minivan broke down right outside a gas station. I was the only one who stayed calm.",
    },
    {
      id: "dad",
      name: "Dad",
      voice: "aura-2-orpheus-en",
      text: "That was the best vacation we ever had. There wasn't a single drop of rain all week. We went to Myrtle Beach. I stopped and asked for directions three times, and all three people were wrong. Yes, the minivan broke down outside a gas station, which I admit was ironic. And I stayed completely calm. Your mother was yelling at a seagull.",
    },
    {
      id: "mike",
      name: "Uncle Mike",
      voice: "aura-2-arcas-en",
      text: "Everybody remembers that trip wrong. We went to the Outer Banks. I know for sure, because I was driving the minivan. It was sunny almost every day. When the minivan broke down outside the gas station, everybody panicked except me. Also, a raccoon rode in the back seat for about an hour. Nobody else talks about the raccoon.",
    },
  ] as ScriptedWitness[],
};

export const SCENE_FACTS = [
  { id: "animal", topic: "What took the cookies", truth: "An orange cat took the cookies." },
  { id: "scarf", topic: "Color of the scarf", truth: "The scarf was yellow." },
  { id: "gifts", topic: "Number of presents", truth: "There were three presents under the tree." },
  { id: "time", topic: "Time on the clock", truth: "The clock showed 3:00." },
  { id: "weather", topic: "The weather outside", truth: "It was snowing outside." },
  { id: "hat", topic: "Who wore a hat", truth: "The person in the blue sweater wore a red Santa hat." },
];

export const SCENE_SCRIPT = {
  title: "The Missing Christmas Cookies",
  prompt: "Describe what you saw. Mention who took the cookies, the scarf, the presents, the clock, the weather outside and the hat.",
  witnesses: [
    {
      id: "emily",
      name: "Emily",
      voice: "aura-2-athena-en",
      text: "I saw everything. A brown dog ran off with the Christmas cookies. Someone was wearing a yellow scarf, and there were three presents under the tree. The clock said three o'clock. It was snowing outside. The person in the blue sweater was wearing a red Santa hat.",
    },
    {
      id: "jake",
      name: "Jake",
      voice: "aura-2-zeus-en",
      text: "I clearly saw an orange cat steal the Christmas cookies. I remember a green scarf and five presents. The clock showed three o'clock. There was snow falling outside the window. Nobody was wearing a hat. I definitely would have noticed that.",
    },
  ] as ScriptedWitness[],
};
