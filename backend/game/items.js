const ITEMS = [
  {
    id: 'car',
    name: 'Vintage Ambassador',
    icon: '🚗',
    basePrice: 800,
    conditions: [
      {
        key: 'mint',
        label: 'VIP Gaadi (Mint Condition)',
        multiplier: 2.0,
        weight: 30,
        clues: [
          'VIP mantri ki gaadi hai, single hand chali hai.',
          'Engine ekdum naya hai, showroom condition!'
        ],
        headlines: [
          '{winner} ne VIP gaadi uda li! ₹{amount} ka bumper munafa!',
          'Shandar deal! {winner} ko mili mint gaadi, ₹{amount} pocket mein!'
        ]
      },
      {
        key: 'used',
        label: 'Average Khatara (Chalti Hai)',
        multiplier: 0.8,
        weight: 40,
        clues: [
          'Roz marra ke liye theek hai, thoda kharcha mangti hai.',
          'Bas battery change karo aur chalao, koi tension nahi.'
        ],
        headlines: [
          '{winner} ne li khatara gaadi! Net ₹{amount} ka hisab hua.',
          '{winner} ki chali gaadi, par net hisab ₹{amount} nikla!'
        ]
      },
      {
        key: 'junk',
        label: 'Total Scrap (Engine Seized)',
        multiplier: 0.1,
        weight: 20,
        clues: [
          'Loha solid hai, par engine ka kam baki hai.',
          'Bas start karke dekhiye, bullet train jaisi bhagegi!'
        ],
        headlines: [
          'DHOOP MEIN DHOKHA! {winner} ne kabaad kharida, ₹{amount} ka chuna!',
          'Engine nikla gayab! {winner} ko laga ₹{amount} ka fatka!'
        ]
      },
      {
        key: 'stolen',
        label: 'Chori Ki Gaadi (Police Seized)',
        multiplier: 0.0,
        weight: 10,
        fine: 400,
        clues: [
          'RTO papers ghar pe bhool gaya, par deal pakki hai.',
          'Gaadi ke saare papers ekdum first class hain, load mat lo.'
        ],
        headlines: [
          'POLICE RAID! {winner} ki gaadi zabt, police ne thoka ₹{amount} ka jurmana!',
          'Hawa nikal gayi! {winner} chori ki gaadi ke chakkar mein ₹{amount} gawa baithe!'
        ]
      }
    ]
  },
  {
    id: 'gold_bar',
    name: '24K Gold Bar',
    icon: '🪙',
    basePrice: 1000,
    conditions: [
      {
        key: 'real',
        label: 'Asli 24K Shuddh Sona',
        multiplier: 2.0,
        weight: 30,
        clues: [
          'Swiss bank ka certified 24-carat sona hai.',
          'Bhai dekh ke hi chamak samajh aa jati hai, 100% pure!'
        ],
        headlines: [
          'MAHA JACKPOT! {winner} ne asli sona hathiya liya! ₹{amount} ka munafa!',
          'Sone pe suhaga! {winner} ban gaye ameer, ₹{amount} ka shuddh faayda!'
        ]
      },
      {
        key: 'mixed',
        label: 'Milaavati Sona (60% Purity)',
        multiplier: 0.6,
        weight: 40,
        clues: [
          'Jeweller ne thoda alloy milaya hai durable rakhne ke liye.',
          'Ghar ka sona hai babu ji, kundan jaisa shuddh!'
        ],
        headlines: [
          'Milaawat ka khel! {winner} ko mila milaavati sona, ₹{amount} ka result.',
          'Chamak feeki nikli! {winner} ke hath laga mixed gold, net ₹{amount}!'
        ]
      },
      {
        key: 'fake',
        label: 'Pital Ka Dabba (Fake Gold)',
        multiplier: 0.1,
        weight: 20,
        clues: [
          'Gold polish kiya hua pital ka tukda hai.',
          'Asli se bhi zyada chamak hai isme, meri guarantee hai!'
        ],
        headlines: [
          'TOPI PEHNA DI! Sone ke naam pe pital mila, {winner} ne gawaye ₹{amount}!',
          'Pital nikla sona nahi! {winner} ko laga ₹{amount} ka 440-volt jhatka!'
        ]
      },
      {
        key: 'smuggled',
        label: 'Smuggled Gold (Customs Fine)',
        multiplier: 0.0,
        weight: 10,
        fine: 500,
        clues: [
          'Dubai se direct custom-free maal laya hoon.',
          'Custom clearance documents sab updated hai bhai!'
        ],
        headlines: [
          'CUSTOMS RAID! {winner} ka sona zabt, bharna pada ₹{amount} penalty!',
          'Hawala fail! {winner} ko smuggled gold par pada ₹{amount} ka bhari chuna!'
        ]
      }
    ]
  },
  {
    id: 'flat',
    name: 'Bandra 2BHK Flat',
    icon: '🏢',
    basePrice: 1500,
    conditions: [
      {
        key: 'luxury',
        label: 'Sea-Facing Luxury Flat',
        multiplier: 2.2,
        weight: 25,
        clues: [
          'Arabian Sea view hai aur clear title registry hai.',
          'Ekdum prime location property, VIP celebrity neighborhood!'
        ],
        headlines: [
          'PROPERTY KING! {winner} ne Bandra flat jeet kar ₹{amount} banaye!',
          'Balle Balle! {winner} ki nikal padi property market mein, net ₹{amount}!'
        ]
      },
      {
        key: 'standard',
        label: 'Standard Society Flat',
        multiplier: 1.0,
        weight: 45,
        clues: [
          'Society purani hai par carpet area kaafi acha hai.',
          'Ekdum ready possession apartment hai sir, kal shift ho jao!'
        ],
        headlines: [
          'Deal barabar! {winner} ne liya 2BHK, net ₹{amount} ka hisab!',
          '{winner} ban gaye flat owner, net hisab ₹{amount}!'
        ]
      },
      {
        key: 'disputed',
        label: 'Court Case Litigation Flat',
        multiplier: 0.4,
        weight: 20,
        clues: [
          'Chacha-bhatija ka court case chal raha hai ispe.',
          'Clear title property hai, koi lafda nahi hai bilkul!'
        ],
        headlines: [
          'COURT CASE MEIN FASA! {winner} ki property vivadit nikli, ₹{amount} ka loss!',
          'Wakil ke chakkar! {winner} litigation flat mein faske ₹{amount} gawa baithe!'
        ]
      },
      {
        key: 'demolition',
        label: 'BMC Demolition Notice',
        multiplier: 0.0,
        weight: 10,
        fine: 600,
        clues: [
          'BMC ka illegal structure notice chipka hua hai.',
          'Municipal approval pass hai, koi tod-fod nahi hogi kabhi!'
        ],
        headlines: [
          'BULLDOZER ACTION! {winner} ki building pe chala BMC hathoda, ₹{amount} barbaad!',
          'Malba hi malba! {winner} par gira demolition ka ₹{amount} jurmana!'
        ]
      }
    ]
  },
  {
    id: 'painting',
    name: 'MF Husain Painting',
    icon: '🎨',
    basePrice: 600,
    conditions: [
      {
        key: 'original',
        label: 'Asli Husain Masterpiece',
        multiplier: 2.5,
        weight: 25,
        clues: [
          'Galleries ne authenticate kiya hai, signed original work.',
          'Private royal collector ki antique painting hai, anmol ratan!'
        ],
        headlines: [
          'ART CONNOISSEUR! {winner} ne asli masterpiece uthaya, ₹{amount} ka jackpot!',
          'Kala ki jeet! {winner} ko mili original painting, ₹{amount} ka net munafa!'
        ]
      },
      {
        key: 'reprint',
        label: 'Canvas Print (Photo Copy)',
        multiplier: 0.5,
        weight: 45,
        clues: [
          'Museum gift shop ka HD canvas printout hai.',
          'Hand-painted oil work hai, canvas ki taaza khushboo dekho!'
        ],
        headlines: [
          'Photo frame nikli! {winner} ko mila canvas print, net ₹{amount}!',
          'Poster bika lakhon mein! {winner} ka print purchase net ₹{amount}!'
        ]
      },
      {
        key: 'forgery',
        label: 'Chor Bazaar Copy (Jali Art)',
        multiplier: 0.1,
        weight: 20,
        clues: [
          'Chor bazaar ke student ne kal raat mein banayi thi.',
          'Ekdum authentic signature match karta hai master se!'
        ],
        headlines: [
          'NAKLI KALAKAAR! {winner} ne raddi copy par lagaye paise, ₹{amount} dube!',
          'Rang utar gaya! {winner} ko nakli painting bech di, ₹{amount} ka loss!'
        ]
      },
      {
        key: 'stolen_art',
        label: 'Museum Stolen Art (Seized)',
        multiplier: 0.0,
        weight: 10,
        fine: 300,
        clues: [
          'National gallery se missing FIR darj hai.',
          'Pushtaini virasat hai hamari, certified clean pedigree!'
        ],
        headlines: [
          'INTERPOL ALERT! {winner} ki painting chori ki nikli, ₹{amount} ka fine laga!',
          'Gallery se chori! {winner} par thoka gaya ₹{amount} ka legal fine!'
        ]
      }
    ]
  },
  {
    id: 'watch',
    name: 'Rolex Daytona',
    icon: '⌚',
    basePrice: 500,
    conditions: [
      {
        key: 'authentic',
        label: 'Asli Swiss Rolex Automatic',
        multiplier: 2.4,
        weight: 25,
        clues: [
          'Original box aur papers ke sath Swiss automatic movement hai.',
          'Ek-ek screw original Geneva manufacture ka hai sir.'
        ],
        headlines: [
          'TIME IS MONEY! {winner} ne asli Rolex pakdi, ₹{amount} ka jackpot!',
          'Shaan ki sawaari! {winner} ki kalai par ₹{amount} ka solid net profit!'
        ]
      },
      {
        key: 'first_copy',
        label: 'Palika First Copy (Quartz)',
        multiplier: 0.4,
        weight: 45,
        clues: [
          'Chalti quartz cell pe hai, door se Rolex lagti hai.',
          'Original oyster steel casing hai, wazan check karo ek baar!'
        ],
        headlines: [
          'First copy nikli! {winner} ko lagi Palika Bazaar ki ghadi, net ₹{amount}!',
          'Battery wali Rolex! {winner} ka ghadi ka sauda net ₹{amount}!'
        ]
      },
      {
        key: 'broken',
        label: 'Sui Atki Hui (Dead Movement)',
        multiplier: 0.1,
        weight: 20,
        clues: [
          'Paani ghus gaya tha, sui 12 baje pe atak gayi hai.',
          'Swiss automatic hai, bas haath hilao to chalu ho jayegi turant!'
        ],
        headlines: [
          '12 BAJ GAYE! {winner} ki ghadi band nikli, ₹{amount} ka ghata!',
          'Kharab machinery! {winner} ne band ghadi par ₹{amount} barbaad kiye!'
        ]
      },
      {
        key: 'customs_hold',
        label: 'Airport Seized Watch',
        multiplier: 0.0,
        weight: 10,
        fine: 250,
        clues: [
          'Duty pay nahi ki thi, airport baggage confiscation piece hai.',
          'Legal import stamp laga hua hai bhai guarantee ke sath!'
        ],
        headlines: [
          'AIRPORT SEIZURE! {winner} ki ghadi pakdi gayi, ₹{amount} ka jurmana bhara!',
          'Customs ne roka! {winner} ko lagi ₹{amount} ki tagdi penalty!'
        ]
      }
    ]
  },
  {
    id: 'diamond',
    name: 'Kohinoor Diamond',
    icon: '💎',
    basePrice: 1200,
    conditions: [
      {
        key: 'flawless',
        label: 'Shuddh Asli Heera (VVS1)',
        multiplier: 2.2,
        weight: 30,
        clues: [
          'GIA certified VVS1 clarity diamond, zero flaws.',
          'Heera hai sada ke liye, natural rough diamond cutting!'
        ],
        headlines: [
          'HEERA HAI SADA KE LIYE! {winner} ne heera jeeta, ₹{amount} ka maha munafa!',
          'Shandar Chamak! {winner} ko mila asli Kohinoor, net ₹{amount} bag mein!'
        ]
      },
      {
        key: 'lab_grown',
        label: 'Lab-Grown Synthetic CVD',
        multiplier: 0.7,
        weight: 40,
        clues: [
          'Chemical vapour deposition se factory mein bana artificial heera.',
          'Khaadan se nikla shuddh heera hai sahab, khud check kar lo!'
        ],
        headlines: [
          'Lab mein bana heera! {winner} ka synthetic diamond net ₹{amount}!',
          'CVD nikla! {winner} ko mila lab-grown stone, net hisab ₹{amount}!'
        ]
      },
      {
        key: 'glass',
        label: 'Kaanch Ka Tukda (Fake CZ)',
        multiplier: 0.1,
        weight: 20,
        clues: [
          'American diamond cubic zirconia hai, asli heera nahi.',
          'Hathoda maro to hathoda toot jayega, itna solid heera hai!'
        ],
        headlines: [
          'KAANCH KA DHOKHA! {winner} ne kaanch ka tukda kharid liya, ₹{amount} dube!',
          'Chamakte kaanch ne luta! {winner} ko laga ₹{amount} ka chuna!'
        ]
      },
      {
        key: 'blood_diamond',
        label: 'Black Market Blood Diamond',
        multiplier: 0.0,
        weight: 10,
        fine: 600,
        clues: [
          'Kimberley process certificate missing hai, smuggled maal hai.',
          'International certified conflict-free gem hai bhai!'
        ],
        headlines: [
          'ILLEGAL GEM! {winner} ka diamond zabt, police ka ₹{amount} penalty!',
          'Black market bust! {winner} ko blood diamond par ₹{amount} ka bhari fine!'
        ]
      }
    ]
  }
];

function shuffle(array) {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function pickConditionByWeight(conditions) {
  const totalWeight = conditions.reduce((sum, c) => sum + (c.weight || 1), 0);
  let random = Math.random() * totalWeight;
  for (const condition of conditions) {
    if (random < condition.weight) {
      return condition;
    }
    random -= condition.weight;
  }
  return conditions[0];
}

function getRandomItemLots(count = 1) {
  const shuffledItems = shuffle([...ITEMS]);
  return shuffledItems.slice(0, count).map((itemDef) => {
    const condition = pickConditionByWeight(itemDef.conditions);
    const clue = condition.clues[Math.floor(Math.random() * condition.clues.length)];
    return {
      id: itemDef.id,
      name: itemDef.name,
      icon: itemDef.icon,
      basePrice: itemDef.basePrice,
      condition,
      clue
    };
  });
}

module.exports = { ITEMS, getRandomItemLots, pickConditionByWeight, shuffle };
