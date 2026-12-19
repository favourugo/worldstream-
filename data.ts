export type Channel = { id: string; name: string; country: string; countryCode: string; category: string; language: string; status: 'directory' | 'verified'; description: string; streamUrl?: string };
export type Movie = { id: string; title: string; year: number; genre: string[]; country: string; era: 'Recent' | 'Classic'; description: string; poster?: string; source: string };

// Clearly labelled local demo records. They are not live channels or licensed movie offers.
export const demoChannels: Channel[] = [
  { id:'demo-ng-news', name:'Africa News Preview', country:'Nigeria', countryCode:'NG', category:'News', language:'English', status:'directory', description:'Sample channel card — connect an authorized broadcaster feed to enable playback.' },
  { id:'demo-gb-culture', name:'Britain Culture Preview', country:'United Kingdom', countryCode:'GB', category:'Culture', language:'English', status:'directory', description:'Sample channel card — no live stream is connected.' },
  { id:'demo-us-cinema', name:'Classic Cinema Preview', country:'United States', countryCode:'US', category:'Movies', language:'English', status:'directory', description:'Sample channel card — no live stream is connected.' },
  { id:'demo-jp-docs', name:'Japan Documentary Preview', country:'Japan', countryCode:'JP', category:'Documentary', language:'Japanese', status:'directory', description:'Sample channel card — no live stream is connected.' },
  { id:'demo-za-sport', name:'South Africa Sports Preview', country:'South Africa', countryCode:'ZA', category:'Sports', language:'English', status:'directory', description:'Sample channel card — no live stream is connected.' },
  { id:'demo-in-ent', name:'India Entertainment Preview', country:'India', countryCode:'IN', category:'Entertainment', language:'Hindi', status:'directory', description:'Sample channel card — no live stream is connected.' }
];
export const demoMovies: Movie[] = [
  {id:'demo-m1',title:'The Adventure Vault',year:1994,genre:['Adventure','Action'],country:'International',era:'Classic',description:'A sample adventure collection card. Replace with a verified, rights-cleared title.',source:'Demo catalogue'},
  {id:'demo-m2',title:'Beyond the Stars',year:2025,genre:['Sci-Fi','Adventure'],country:'International',era:'Recent',description:'A sample recent-release card. Availability and rights must be confirmed title by title.',source:'Demo catalogue'},
  {id:'demo-m3',title:'Mystery Nights',year:1988,genre:['Thriller','Crime'],country:'United Kingdom',era:'Classic',description:'A sample mystery collection card.',source:'Demo catalogue'},
  {id:'demo-m4',title:'Laugh Out Loud',year:2003,genre:['Comedy'],country:'United States',era:'Classic',description:'A sample comedy collection card.',source:'Demo catalogue'},
  {id:'demo-m5',title:'Love Stories',year:2024,genre:['Romance','Drama'],country:'India',era:'Recent',description:'A sample romance collection card.',source:'Demo catalogue'},
  {id:'demo-m6',title:'Action Universe',year:2026,genre:['Action'],country:'International',era:'Recent',description:'A sample action collection card.',source:'Demo catalogue'}
];
export const genres = ['All','Action','Adventure','Animation','Comedy','Crime','Documentary','Drama','Family','Fantasy','Horror','Movies','Music','News','Romance','Sci-Fi','Sports','Thriller'];
