// Italian pack. Same format as es.js.
PACKS.it = {
  code: 'it', name: 'Italian', flag: '🇮🇹', speech: 'it-IT',
  units: [
    { title: 'First words', level: 'A1', desc: 'Greetings and introductions', lessons: [
      { id: 'it-1-1', icon: '👋', title: 'Greetings', items: [
        ['Ciao', 'Hello / Bye'], ['Buongiorno', 'Good morning'], ['Buonasera', 'Good evening'],
        ['Buonanotte', 'Good night'], ['Arrivederci', 'Goodbye'], ['A dopo', 'See you later'],
        ['Per favore', 'Please'], ['Grazie', 'Thank you'], ['Prego', "You're welcome"], ['Scusa', 'Sorry']] },
      { id: 'it-1-2', icon: '🙋', title: 'Introductions', items: [
        ['Mi chiamo Anna', 'My name is Anna'], ['Come ti chiami?', 'What is your name?'],
        ['Piacere', 'Nice to meet you'], ['Come stai?', 'How are you?'], ['Sto bene', 'I am fine'],
        ['Sono degli Stati Uniti', 'I am from the United States'], ['Di dove sei?', 'Where are you from?'],
        ["Parlo un po' di italiano", 'I speak a little Italian']] },
      { id: 'it-1-3', icon: '🆘', title: 'Survival phrases', items: [
        ['Sì', 'Yes'], ['Non capisco', "I don't understand"], ['Puoi ripetere?', 'Can you repeat?'],
        ['Più lentamente, per favore', 'Slower, please'], ['Non lo so', "I don't know"],
        ['Parli inglese?', 'Do you speak English?'], ['Aiuto', 'Help']] },
    ]},
    { title: 'Everyday life', level: 'A1', desc: 'Food and numbers', lessons: [
      { id: 'it-2-1', icon: '🍝', title: 'Food & drink', items: [
        ["l'acqua", 'the water'], ['il pane', 'the bread'], ['il latte', 'the milk'], ['il caffè', 'the coffee'],
        ['la mela', 'the apple'], ['il formaggio', 'the cheese'], ['Vorrei un caffè', 'I would like a coffee'],
        ['Ho fame', 'I am hungry'], ['Ho sete', 'I am thirsty']] },
      { id: 'it-2-2', icon: '🍽️', title: 'At the restaurant', items: [
        ['Il conto, per favore', 'The check, please'], ['Mi piace la pizza', 'I like pizza'],
        ['Quanto costa?', 'How much does it cost?'], ['Un tavolo per due', 'A table for two'],
        ['Vorrei il menù', 'I would like the menu'], ['È buonissimo', 'It is delicious']] },
      { id: 'it-2-3', icon: '🔢', title: 'Numbers 1–10', items: [
        ['uno', 'one'], ['due', 'two'], ['tre', 'three'], ['quattro', 'four'], ['cinque', 'five'],
        ['sei', 'six'], ['sette', 'seven'], ['otto', 'eight'], ['nove', 'nine'], ['dieci', 'ten']] },
    ]},
  ],
  dialogues: [
    { id: 'it-d1', title: 'Meeting someone', turns: [
      { who: 'npc', t: 'Ciao! Come ti chiami?', e: 'Hi! What is your name?' },
      { who: 'you', t: 'Mi chiamo Anna', e: 'My name is Anna' },
      { who: 'npc', t: 'Piacere, Anna. Di dove sei?', e: 'Nice to meet you, Anna. Where are you from?' },
      { who: 'you', t: 'Sono degli Stati Uniti', e: 'I am from the United States' },
    ]},
    { id: 'it-d2', title: 'At the café', turns: [
      { who: 'npc', t: 'Buongiorno. Cosa desidera?', e: 'Good morning. What would you like?' },
      { who: 'you', t: 'Vorrei un caffè, per favore', e: 'I would like a coffee, please' },
      { who: 'npc', t: 'Certo. Altro?', e: 'Sure. Anything else?' },
      { who: 'you', t: 'Grazie, arrivederci', e: 'Thanks, goodbye' },
    ]},
  ],
};
