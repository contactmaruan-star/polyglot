// Spanish pack. Items are [target, english]. Add units/lessons freely.
PACKS.es = {
  code: 'es', name: 'Spanish', flag: '🇪🇸', speech: 'es-ES',
  units: [
    { title: 'First words', level: 'A1', desc: 'Greetings and introductions', lessons: [
      { id: 'es-1-1', icon: '👋', title: 'Greetings', items: [
        ['Hola', 'Hello'], ['Buenos días', 'Good morning'], ['Buenas tardes', 'Good afternoon'],
        ['Buenas noches', 'Good night'], ['Adiós', 'Goodbye'], ['Hasta luego', 'See you later'],
        ['Por favor', 'Please'], ['Gracias', 'Thank you'], ['De nada', "You're welcome"], ['Perdón', 'Sorry']] },
      { id: 'es-1-2', icon: '🙋', title: 'Introductions', items: [
        ['Me llamo Ana', 'My name is Ana'], ['¿Cómo te llamas?', 'What is your name?'],
        ['Mucho gusto', 'Nice to meet you'], ['¿Cómo estás?', 'How are you?'], ['Estoy bien', 'I am fine'],
        ['Soy de Estados Unidos', 'I am from the United States'], ['¿De dónde eres?', 'Where are you from?'],
        ['Hablo un poco de español', 'I speak a little Spanish']] },
      { id: 'es-1-3', icon: '🆘', title: 'Survival phrases', items: [
        ['Sí', 'Yes'], ['No entiendo', "I don't understand"], ['¿Puedes repetir?', 'Can you repeat?'],
        ['Más despacio, por favor', 'Slower, please'], ['¿Cómo se dice?', 'How do you say it?'],
        ['No sé', "I don't know"], ['¿Hablas inglés?', 'Do you speak English?'], ['Ayuda', 'Help']] },
    ]},
    { title: 'Everyday life', level: 'A1', desc: 'Food, family, numbers', lessons: [
      { id: 'es-2-1', icon: '🍞', title: 'Food & drink', items: [
        ['el agua', 'the water'], ['el pan', 'the bread'], ['la leche', 'the milk'], ['el café', 'the coffee'],
        ['la manzana', 'the apple'], ['el queso', 'the cheese'], ['Quiero un café', 'I want a coffee'],
        ['Tengo hambre', 'I am hungry'], ['Tengo sed', 'I am thirsty']] },
      { id: 'es-2-2', icon: '🍽️', title: 'At the restaurant', items: [
        ['La cuenta, por favor', 'The check, please'], ['Me gusta la pizza', 'I like pizza'],
        ['¿Cuánto cuesta?', 'How much does it cost?'], ['Una mesa para dos', 'A table for two'],
        ['Quisiera el menú', 'I would like the menu'], ['Está delicioso', 'It is delicious']] },
      { id: 'es-2-3', icon: '👨‍👩‍👧', title: 'Family', items: [
        ['la madre', 'the mother'], ['el padre', 'the father'], ['el hermano', 'the brother'],
        ['la hermana', 'the sister'], ['el amigo', 'the friend'], ['Tengo dos hermanos', 'I have two brothers'],
        ['Mi familia es grande', 'My family is big'], ['Ella es mi amiga', 'She is my friend']] },
      { id: 'es-2-4', icon: '🔢', title: 'Numbers 1–10', items: [
        ['uno', 'one'], ['dos', 'two'], ['tres', 'three'], ['cuatro', 'four'], ['cinco', 'five'],
        ['seis', 'six'], ['siete', 'seven'], ['ocho', 'eight'], ['nueve', 'nine'], ['diez', 'ten']] },
    ]},
    { title: 'Getting around', level: 'A1', desc: 'Travel and directions', lessons: [
      { id: 'es-3-1', icon: '🧭', title: 'Directions', items: [
        ['¿Dónde está el baño?', 'Where is the bathroom?'], ['a la izquierda', 'to the left'],
        ['a la derecha', 'to the right'], ['todo recto', 'straight ahead'], ['Estoy perdido', 'I am lost'],
        ['cerca', 'near'], ['lejos', 'far']] },
      { id: 'es-3-2', icon: '✈️', title: 'Travel', items: [
        ['el hotel', 'the hotel'], ['el aeropuerto', 'the airport'], ['Necesito un taxi', 'I need a taxi'],
        ['El tren sale a las ocho', 'The train leaves at eight'], ['Voy a la playa', 'I am going to the beach'],
        ['Una habitación, por favor', 'A room, please']] },
    ]},
  ],
  dialogues: [
    { id: 'es-d1', title: 'Meeting someone', turns: [
      { who: 'npc', t: '¡Hola! ¿Cómo te llamas?', e: 'Hi! What is your name?' },
      { who: 'you', t: 'Me llamo Ana', e: 'My name is Ana' },
      { who: 'npc', t: 'Mucho gusto, Ana. ¿De dónde eres?', e: 'Nice to meet you, Ana. Where are you from?' },
      { who: 'you', t: 'Soy de Estados Unidos', e: 'I am from the United States' },
      { who: 'npc', t: '¡Qué bien! ¿Hablas español?', e: 'Great! Do you speak Spanish?' },
      { who: 'you', t: 'Hablo un poco de español', e: 'I speak a little Spanish' },
    ]},
    { id: 'es-d2', title: 'At the café', turns: [
      { who: 'npc', t: 'Buenos días. ¿Qué quieres?', e: 'Good morning. What do you want?' },
      { who: 'you', t: 'Quiero un café, por favor', e: 'I want a coffee, please' },
      { who: 'npc', t: 'Claro. ¿Algo más?', e: 'Sure. Anything else?' },
      { who: 'you', t: 'Un pan también', e: 'A bread too' },
      { who: 'npc', t: 'Son tres euros.', e: 'That is three euros.' },
      { who: 'you', t: 'Gracias, hasta luego', e: 'Thanks, see you later' },
    ]},
  ],
};
