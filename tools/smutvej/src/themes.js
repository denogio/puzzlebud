// The Smutvej stories: one parent animal looks for its young, who hides at
// one of six places behind the exits. Each story also names five items the
// child can collect along the way.

export const ANIMALS = {
  fox: {
    title: 'Skumringsskovens Eventyrlabyrint',
    kicker: 'Skovens Mysterium',
    parent: 'Mor-ræv',
    parentLower: 'mor-ræv',
    child: 'Ræveungen Birk',
    childName: 'Birk',
    pronoun: 'ham',
    story: 'Birk er blevet væk i Skumringsskoven! Hjælp mor-ræv med at finde den eneste rigtige vej til ham.',
    spots: [
      { name: 'Hul eg', type: 'oak' },
      { name: 'Klippehule', type: 'cave' },
      { name: 'Mosehøj', type: 'moss' },
      { name: 'Grantykning', type: 'pine' },
      { name: 'Rævegrav', type: 'burrow' },
      { name: 'Bregnekrat', type: 'bush' }
    ],
    clues: [
      { id: 'paw', label: 'Rævespor' },
      { id: 'pinecone', label: 'Grankogle' },
      { id: 'feather', label: 'Uglefjer' },
      { id: 'berry', label: 'Skovbær' },
      { id: 'leaf', label: 'Egeblad' }
    ]
  },
  cat: {
    title: 'Landsbyens Hemmelige Labyrint',
    kicker: 'Landsbyens Eventyr',
    parent: 'Mor-kat',
    parentLower: 'mor-kat',
    child: 'Kattekillingen Mille',
    childName: 'Mille',
    pronoun: 'hende',
    story: 'Mille er listet væk i skumringen! Hjælp mor-kat med at finde den eneste rigtige vej til hende.',
    spots: [
      { name: 'Høloft', type: 'barn' },
      { name: 'Haveskur', type: 'house' },
      { name: 'Brændestabel', type: 'oak' },
      { name: 'Drivhus', type: 'tent' },
      { name: 'Bærbusk', type: 'bush' },
      { name: 'Stentrappe', type: 'cave' }
    ],
    clues: [
      { id: 'yarn', label: 'Garnnøgle' },
      { id: 'paw', label: 'Potespor' },
      { id: 'fish', label: 'Fiskeben' },
      { id: 'feather', label: 'Fjer' },
      { id: 'leaf', label: 'Haveblad' }
    ]
  },
  owl: {
    title: 'Natteskovens Stjernelabyrint',
    kicker: 'Nattens Mysterium',
    parent: 'Ugle-mor',
    parentLower: 'ugle-mor',
    child: 'Ugleungen Otto',
    childName: 'Otto',
    pronoun: 'ham',
    story: 'Otto er fløjet vild mellem trætoppene! Hjælp ugle-mor med at finde den eneste rigtige vej til ham.',
    spots: [
      { name: 'Klokketårn', type: 'house' },
      { name: 'Gammel eg', type: 'oak' },
      { name: 'Uglebo', type: 'nest' },
      { name: 'Måneklippe', type: 'cave' },
      { name: 'Fyrretop', type: 'pine' },
      { name: 'Mosestub', type: 'moss' }
    ],
    clues: [
      { id: 'feather', label: 'Uglefjer' },
      { id: 'star', label: 'Stjernestøv' },
      { id: 'pinecone', label: 'Fyrrekogle' },
      { id: 'acorn', label: 'Agern' },
      { id: 'berry', label: 'Natbær' }
    ]
  },
  hedgehog: {
    title: 'Efterårsskovens Bladlabyrint',
    kicker: 'Efterårets Eventyr',
    parent: 'Pindsvine-mor',
    parentLower: 'pindsvine-mor',
    child: 'Pindsvineungen Prik',
    childName: 'Prik',
    pronoun: 'ham',
    story: 'Prik er trillet væk i skovbunden! Hjælp pindsvine-mor med at finde den eneste rigtige vej til ham.',
    spots: [
      { name: 'Bladbunke', type: 'moss' },
      { name: 'Hul stamme', type: 'oak' },
      { name: 'Kvasbunke', type: 'bush' },
      { name: 'Æbletræ', type: 'pine' },
      { name: 'Jordhule', type: 'burrow' },
      { name: 'Stengærde', type: 'cave' }
    ],
    clues: [
      { id: 'leaf', label: 'Ahornblad' },
      { id: 'berry', label: 'Vildt æble' },
      { id: 'acorn', label: 'Kastanje' },
      { id: 'paw', label: 'Små spor' },
      { id: 'pinecone', label: 'Kogle' }
    ]
  },
  squirrel: {
    title: 'Egetræets Nøddelabyrint',
    kicker: 'Skovtoppens Eventyr',
    parent: 'Egern-mor',
    parentLower: 'egern-mor',
    child: 'Egernungen Nødde',
    childName: 'Nødde',
    pronoun: 'ham',
    story: 'Nødde er hoppet væk på jagt efter nødder! Hjælp egern-mor med at finde den eneste rigtige vej til ham.',
    spots: [
      { name: 'Nøddehule', type: 'oak' },
      { name: 'Kvistrede', type: 'nest' },
      { name: 'Hasselbusk', type: 'bush' },
      { name: 'Grantop', type: 'pine' },
      { name: 'Trærod', type: 'burrow' },
      { name: 'Mossten', type: 'moss' }
    ],
    clues: [
      { id: 'acorn', label: 'Hasselnød' },
      { id: 'pinecone', label: 'Grankogle' },
      { id: 'leaf', label: 'Egeblad' },
      { id: 'paw', label: 'Klospor' },
      { id: 'berry', label: 'Brombær' }
    ]
  },
  wolf: {
    title: 'Fjeldets Sneklædte Labyrint',
    kicker: 'Fjeldets Mysterium',
    parent: 'Ulve-mor',
    parentLower: 'ulve-mor',
    child: 'Ulveungen Fenris',
    childName: 'Fenris',
    pronoun: 'ham',
    story: 'Fenris er faret vild i måneskinnet! Hjælp ulve-mor med at finde den eneste rigtige vej til ham.',
    spots: [
      { name: 'Isgrotte', type: 'cave' },
      { name: 'Fjeldhule', type: 'burrow' },
      { name: 'Snegran', type: 'pine' },
      { name: 'Klippespalte', type: 'moss' },
      { name: 'Vindfald', type: 'oak' },
      { name: 'Fjeldhytte', type: 'house' }
    ],
    clues: [
      { id: 'paw', label: 'Ulvespor' },
      { id: 'star', label: 'Iskrystal' },
      { id: 'pinecone', label: 'Fjeldkogle' },
      { id: 'feather', label: 'Ravnefjer' },
      { id: 'berry', label: 'Fjeld-bær' }
    ]
  },
  otter: {
    title: 'Skovåens Snoede Labyrint',
    kicker: 'Åens Eventyr',
    parent: 'Odder-mor',
    parentLower: 'odder-mor',
    child: 'Odderungen Plask',
    childName: 'Plask',
    pronoun: 'ham',
    story: 'Plask er svømmet for langt langs åen! Hjælp odder-mor med at finde den eneste rigtige vej til ham.',
    spots: [
      { name: 'Bæverdæmning', type: 'oak' },
      { name: 'Sivkrat', type: 'bush' },
      { name: 'Åbred-hule', type: 'burrow' },
      { name: 'Vandsten', type: 'cave' },
      { name: 'Åkandevig', type: 'water' },
      { name: 'Piletræ', type: 'moss' }
    ],
    clues: [
      { id: 'fish', label: 'Lille fisk' },
      { id: 'water', label: 'Vanddråbe' },
      { id: 'paw', label: 'Svømmespor' },
      { id: 'leaf', label: 'Åkandeblad' },
      { id: 'feather', label: 'Andefjer' }
    ]
  },
  rabbit: {
    title: 'Blomsterengens Labyrint',
    kicker: 'Engens Eventyr',
    parent: 'Kanin-mor',
    parentLower: 'kanin-mor',
    child: 'Kaninungen Nino',
    childName: 'Nino',
    pronoun: 'ham',
    story: 'Nino er hoppet for langt væk fra engen! Hjælp kanin-mor med at finde den eneste rigtige vej til ham.',
    spots: [
      { name: 'Kaninhule', type: 'burrow' },
      { name: 'Kløverhøj', type: 'moss' },
      { name: 'Hybenbusk', type: 'bush' },
      { name: 'Gammel lade', type: 'barn' },
      { name: 'Hul stub', type: 'oak' },
      { name: 'Stenbunke', type: 'cave' }
    ],
    clues: [
      { id: 'carrot', label: 'Gulerod' },
      { id: 'leaf', label: 'Kløverblad' },
      { id: 'paw', label: 'Hoppende spor' },
      { id: 'berry', label: 'Jordbær' },
      { id: 'star', label: 'Mælkebøtte' }
    ]
  },
  panda: {
    title: 'Bambusskovens Tågelabyrint',
    kicker: 'Østens Eventyr',
    parent: 'Panda-mor',
    parentLower: 'panda-mor',
    child: 'Pandaungen Bao',
    childName: 'Bao',
    pronoun: 'ham',
    story: 'Bao er rullet væk i den tætte bambusskov! Hjælp panda-mor med at finde den eneste rigtige vej til ham.',
    spots: [
      { name: 'Bambuslund', type: 'bamboo' },
      { name: 'Tågeklippe', type: 'cave' },
      { name: 'Tempelruin', type: 'house' },
      { name: 'Åkandedam', type: 'water' },
      { name: 'Mosgrotte', type: 'moss' },
      { name: 'Bambushytte', type: 'tent' }
    ],
    clues: [
      { id: 'bamboo', label: 'Bambusskud' },
      { id: 'paw', label: 'Pandaspor' },
      { id: 'leaf', label: 'Bambusblad' },
      { id: 'water', label: 'Dugdråbe' },
      { id: 'berry', label: 'Skovbær' }
    ]
  },
  koala: {
    title: 'Eukalyptusskovens Labyrint',
    kicker: 'Australiens Eventyr',
    parent: 'Koala-mor',
    parentLower: 'koala-mor',
    child: 'Koalaungen Koby',
    childName: 'Koby',
    pronoun: 'ham',
    story: 'Koby er klatret for langt væk i eukalyptusskoven! Hjælp koala-mor med at finde den eneste rigtige vej til ham.',
    spots: [
      { name: 'Eukalyptus', type: 'oak' },
      { name: 'Grenrede', type: 'nest' },
      { name: 'Rød klippe', type: 'cave' },
      { name: 'Buskkrat', type: 'bush' },
      { name: 'Vandhul', type: 'water' },
      { name: 'Hul stamme', type: 'burrow' }
    ],
    clues: [
      { id: 'leaf', label: 'Eukalyptusblad' },
      { id: 'paw', label: 'Klatrespor' },
      { id: 'feather', label: 'Papegøjefjer' },
      { id: 'acorn', label: 'Frøkapsel' },
      { id: 'star', label: 'Solstråle' }
    ]
  },
  lion: {
    title: 'Savannens Solskinslabyrint',
    kicker: 'Afrikas Eventyr',
    parent: 'Løve-mor',
    parentLower: 'løve-mor',
    child: 'Løveungen Leo',
    childName: 'Leo',
    pronoun: 'ham',
    story: 'Leo er listet for langt ud i det høje savannegræs! Hjælp løve-mor med at finde den eneste rigtige vej til ham.',
    spots: [
      { name: 'Akacietræ', type: 'palm' },
      { name: 'Solklippe', type: 'cave' },
      { name: 'Vandhul', type: 'water' },
      { name: 'Græskrat', type: 'bush' },
      { name: 'Termithøj', type: 'moss' },
      { name: 'Skyggehule', type: 'burrow' }
    ],
    clues: [
      { id: 'paw', label: 'Løvespor' },
      { id: 'star', label: 'Solsten' },
      { id: 'leaf', label: 'Akacieblad' },
      { id: 'feather', label: 'Strudsefjer' },
      { id: 'water', label: 'Vanddråbe' }
    ]
  },
  penguin: {
    title: 'Sydpolens Islabyrint',
    kicker: 'Antarktis Eventyr',
    parent: 'Pingvin-mor',
    parentLower: 'pingvin-mor',
    child: 'Pingvinungen Pip',
    childName: 'Pip',
    pronoun: 'ham',
    story: 'Pip er gledet på maven for langt ud på isen! Hjælp pingvin-mor med at finde den eneste rigtige vej til ham.',
    spots: [
      { name: 'Isbjerg', type: 'ice' },
      { name: 'Snehule', type: 'cave' },
      { name: 'Isflage', type: 'water' },
      { name: 'Forskertelt', type: 'tent' },
      { name: 'Sneklippe', type: 'moss' },
      { name: 'Isgrotte', type: 'burrow' }
    ],
    clues: [
      { id: 'fish', label: 'Lille sild' },
      { id: 'star', label: 'Snefnug' },
      { id: 'paw', label: 'Svømmefod' },
      { id: 'water', label: 'Isdråbe' },
      { id: 'feather', label: 'Dunfjer' }
    ]
  },
  elephant: {
    title: 'Regnskovens Kæmpelabyrint',
    kicker: 'Regnskovens Eventyr',
    parent: 'Elefant-mor',
    parentLower: 'elefant-mor',
    child: 'Elefantungen Elli',
    childName: 'Elli',
    pronoun: 'hende',
    story: 'Elli er trampet væk efter en sommerfugl i regnskoven! Hjælp elefant-mor med at finde den eneste rigtige vej til hende.',
    spots: [
      { name: 'Palmelund', type: 'palm' },
      { name: 'Vandfald', type: 'water' },
      { name: 'Bambuskrat', type: 'bamboo' },
      { name: 'Junglehule', type: 'cave' },
      { name: 'Bregnehøj', type: 'bush' },
      { name: 'Kæmpetræ', type: 'oak' }
    ],
    clues: [
      { id: 'banana', label: 'Vild banan' },
      { id: 'paw', label: 'Stort spor' },
      { id: 'leaf', label: 'Palmeblad' },
      { id: 'water', label: 'Regndråbe' },
      { id: 'berry', label: 'Mango' }
    ]
  },
  sloth: {
    title: 'Junglens Trætop-labyrint',
    kicker: 'Junglens Eventyr',
    parent: 'Dovendyrs-mor',
    parentLower: 'dovendyrs-mor',
    child: 'Dovendyrsungen Bongo',
    childName: 'Bongo',
    pronoun: 'ham',
    story: 'Bongo er langsomt klatret væk mellem lianerne! Hjælp dovendyrs-mor med at finde den eneste rigtige vej til ham.',
    spots: [
      { name: 'Lian-træ', type: 'palm' },
      { name: 'Hængereden', type: 'nest' },
      { name: 'Bambusgren', type: 'bamboo' },
      { name: 'Mosklippe', type: 'moss' },
      { name: 'Junglebusk', type: 'bush' },
      { name: 'Træhule', type: 'oak' }
    ],
    clues: [
      { id: 'leaf', label: 'Jungleblad' },
      { id: 'banana', label: 'Frugt' },
      { id: 'feather', label: 'Tukanfjer' },
      { id: 'paw', label: 'Klospor' },
      { id: 'berry', label: 'Junglebær' }
    ]
  }
};

export const ANIMAL_KEYS = Object.keys(ANIMALS);
