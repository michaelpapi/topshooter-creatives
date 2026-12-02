// Everything the site says lives here. To add his work later, fill in the
// `video`, `youtube`, `poster` and `photos` fields: the pages and the 3D set
// pick them up automatically.

export const SITE_URL = 'https://topshooter.netlify.app';

export const profile = {
  name: 'Aduluso Chimdiebube Nwaobasi',
  short: 'Aduluso Nwaobasi',
  brand: 'Topshooter Creatives',
  roles: 'Creative director, cinematographer, and portrait, editorial and fashion photographer',
  /** how his photography is described wherever it is named */
  photoRole: 'portrait, editorial and fashion photographer',
  reach: 'Clients worldwide, on set or remote',
  email: 'adulusochimdi@gmail.com',
  phone: '+234 916 032 9006',
  phoneHref: '+2349160329006',
  whatsapp: '2349160329006',
  instagram: 'https://www.instagram.com/topshooter3pe/',
  instagramHandle: '@Topshooter3pe',
  /** add /img/portrait.webp and set this to show his photo */
  portrait: '/img/portrait.webp' as string,
};

export type SceneId = 'reel' | 'music-videos' | 'commercials' | 'photography' | 'post-production' | 'about' | 'book';

export interface Scene {
  id: SceneId;
  /** short name for the shot list (menu) */
  name: string;
  title: string;
  lede: string;
  /** what the viewfinder shows */
  slate: string;
  description: string;
}

export const scenes: Scene[] = [
  {
    id: 'reel',
    name: 'Reel',
    title: 'Showreel',
    slate: 'SHOWREEL',
    lede: 'A cut of recent music videos, commercials and event work.',
    description: 'The Topshooter Creatives showreel: music videos, commercials, AI productions and event work.',
  },
  {
    id: 'music-videos',
    name: 'Music videos',
    title: 'Music videos',
    slate: 'MUSIC VIDEOS',
    lede: 'Direction, cinematography and the edit, from treatment and storyboard to the final grade.',
    description: 'Music videos directed, shot and edited by Topshooter Creatives, including work for Winnar and Carroo.',
  },
  {
    id: 'commercials',
    name: 'Commercials and AI',
    title: 'Commercials and AI productions',
    slate: 'COMMERCIALS / AI',
    lede: 'Branded content and advertising for clients at home and abroad, with generative AI built into the workflow so ambitious ideas stay within budget.',
    description: 'Commercials, ad campaigns and AI-powered productions by Topshooter Creatives.',
  },
  {
    id: 'photography',
    name: 'Photography',
    title: 'Photography',
    slate: 'STILLS',
    lede: 'Portrait, editorial and fashion photography, plus live events, shot and retouched in-house since 2017.',
    description: 'Portrait, editorial and fashion photography, and live event coverage, by Topshooter Creatives.',
  },
  {
    id: 'post-production',
    name: 'Post',
    title: 'Editing, colour and sound',
    slate: 'POST',
    lede: 'Editing, colour grading, sound and motion graphics, finished in DaVinci Resolve, Premiere Pro and After Effects.',
    description: 'Video editing, colour grading, sound design and motion graphics by Topshooter Creatives.',
  },
  {
    id: 'about',
    name: 'About',
    title: 'About',
    slate: 'ABOUT',
    lede: 'Founder of Topshooter Creatives.',
    description: 'About Aduluso Chimdiebube Nwaobasi, creative director, cinematographer, and portrait, editorial and fashion photographer.',
  },
  {
    id: 'book',
    name: 'Book a shoot',
    title: 'Book a shoot',
    slate: 'CALL SHEET',
    lede: 'Fill in the call sheet. It opens as a message to me, and we’ll take it from there.',
    description: 'Book Topshooter Creatives for a music video, commercial, AI production, portrait, editorial or fashion shoot, or event.',
  },
];

export const sceneById = (id: SceneId) => scenes.find((s) => s.id === id)!;

/* ---------------------------------------------------------------- */
/* Work: leave `video`, `youtube` and `poster` empty until files arrive */

export interface Film {
  /** leave out when a cut has no name yet; the card then shows only its role */
  title?: string;
  artist?: string;
  client?: string;
  role: string;
  year?: string;
  /** path to an MP4 in /public/video, e.g. '/video/hold-me.mp4' */
  video?: string;
  /** a YouTube video id, used if there's no MP4 */
  youtube?: string;
  /** a still for the card, e.g. '/img/hold-me.webp' */
  poster?: string;
  link?: string;
  /** 9:16 footage: plays in a full-screen viewer instead of in the card */
  vertical?: boolean;
  /** running time in seconds, shown on the card */
  seconds?: number;
}

export const showreel: Film = { title: 'Showreel', role: 'Directed, shot and edited' };

export const musicVideos: Film[] = [
  { role: 'Music video', video: '/video/mv-cut-4.mp4', poster: '/img/posters/mv-cut-4.webp', seconds: 20 },
];

/** vertical visualizers */
export const visualizers: Film[] = [
  { title: 'Miliki', role: 'Visualizer', video: '/video/miliki-1.mp4', poster: '/img/posters/miliki-1.webp', seconds: 28, vertical: true },
  { title: 'Miliki', role: 'Visualizer', video: '/video/miliki-2.mp4', poster: '/img/posters/miliki-2.webp', seconds: 17, vertical: true },
  { title: 'Miliki', role: 'Visualizer', video: '/video/miliki-3.mp4', poster: '/img/posters/miliki-3.webp', seconds: 17, vertical: true },
  { title: 'Miliki', role: 'Visualizer', video: '/video/miliki-4.mp4', poster: '/img/posters/miliki-4.webp', seconds: 30, vertical: true },
  { title: 'Miliki', role: 'Visualizer', video: '/video/miliki-5.mp4', poster: '/img/posters/miliki-5.webp', seconds: 28, vertical: true },
];

export const musicProcess = [
  { step: 'Treatment', text: 'The idea, references and look, agreed with the artist before anything is booked.' },
  { step: 'Storyboard and shot list', text: 'Every set-up planned, so the shoot day runs on time and nothing is missed.' },
  { step: 'Shoot', text: 'Directed and shot by me, with a crew sized to the budget.' },
  { step: 'Edit, grade and sound', text: 'Cut to the track, graded to the look and delivered in every format the release needs.' },
];

export const commercialWork: Film[] = [
  { role: 'AI film', video: '/video/ai-1.mp4', poster: '/img/posters/ai-1.webp', seconds: 125 },
  { role: 'AI film', video: '/video/ai-4.mp4', poster: '/img/posters/ai-4.webp', seconds: 166 },
];

/** vertical fashion films */
export const fashionFilms: Film[] = [
  { title: 'Omen × 3PE', role: 'Fashion film', video: '/video/omen-1.mp4', poster: '/img/posters/omen-1.webp', seconds: 17, vertical: true },
  { title: 'Omen × 3PE', role: 'Fashion film', video: '/video/omen-3.mp4', poster: '/img/posters/omen-3.webp', seconds: 11, vertical: true },
];

export const commercialServices = [
  { name: 'Commercials and ad campaigns', text: 'Concept, storyboard, production and delivery for brands and agencies.' },
  { name: 'AI filmmaking', text: 'Generated video and imagery, directed shot by shot and finished like live action.' },
  { name: 'Characters and environments', text: 'Consistent AI characters and worlds for campaigns and series.' },
  { name: 'Hybrid productions', text: 'Live-action footage extended with generative scenes, effects and set extensions.' },
];

export const aiTools = ['Higgsfield AI', 'Generative image and video models', 'After Effects', 'DaVinci Resolve'];

export const photoKinds = ['Portrait', 'Editorial', 'Fashion', 'Event'] as const;
export type PhotoKind = (typeof photoKinds)[number];
export interface Photo {
  src: string;
  alt: string;
  kind: PhotoKind;
  /** also hung on the photo-set backdrop in the 3D scene (keep this to about ten) */
  print?: boolean;
}
/** add files to /public/img/photos and list them here; the order is the order on the page */
export const photos: Photo[] = [
  { src: '/img/photos/portrait-01.webp', alt: 'Woman with soda cans in her hair against green foliage', kind: 'Editorial', print: true },
  { src: '/img/photos/portrait-02.webp', alt: 'Woman in white sunglasses and a printed headscarf', kind: 'Fashion', print: true },
  { src: '/img/photos/portrait-03.webp', alt: 'Man with a silver chain against a lilac backdrop', kind: 'Portrait', print: true },
  { src: '/img/photos/portrait-04.webp', alt: 'Black and white close portrait of a man with a silver chain', kind: 'Portrait', print: true },
  { src: '/img/photos/portrait-05.webp', alt: 'Man framed by red flowers', kind: 'Editorial', print: true },
  { src: '/img/photos/portrait-06.webp', alt: 'Woman with long red locs lying on a green floor', kind: 'Editorial', print: true },
  { src: '/img/photos/portrait-07.webp', alt: 'Man in a striped suit with face paint standing in tall grass', kind: 'Fashion', print: true },
  { src: '/img/photos/portrait-08.webp', alt: 'Woman with long braids and sunglasses in a denim jacket', kind: 'Fashion', print: true },
  { src: '/img/photos/portrait-09.webp', alt: 'Close portrait of a man in a grey blazer with a silver hoop earring', kind: 'Portrait' },
  { src: '/img/photos/portrait-10.webp', alt: 'Man in a patterned shirt and shorts standing by a pond', kind: 'Fashion', print: true },
  { src: '/img/photos/portrait-11.webp', alt: 'Man in round glasses and a black sweater resting his chin on his hand', kind: 'Portrait' },
  { src: '/img/photos/portrait-12.webp', alt: 'Woman with soda cans in her hair looking up at the camera', kind: 'Editorial' },
  { src: '/img/photos/portrait-13.webp', alt: 'Man in a blue-sleeved sweatshirt with arms outstretched on a hill', kind: 'Fashion' },
  { src: '/img/photos/portrait-14.webp', alt: 'Man in profile with a hoop earring and a black turtleneck', kind: 'Portrait' },
  { src: '/img/photos/portrait-15.webp', alt: 'Man in a striped suit raising an arm in tall grass', kind: 'Fashion' },
  { src: '/img/photos/portrait-16.webp', alt: 'Woman in a green off-shoulder top by a rustic wall', kind: 'Fashion' },
  { src: '/img/photos/portrait-17.webp', alt: 'Man in a brown jacket resting on a rock, looking at the camera', kind: 'Editorial' },
  { src: '/img/photos/portrait-18.webp', alt: 'Man in a navy blazer looking up with his eyes closed', kind: 'Portrait' },
  { src: '/img/photos/portrait-19.webp', alt: 'Man in a blue and white sweatshirt reaching up in tall dry grass', kind: 'Fashion' },
  { src: '/img/photos/portrait-20.webp', alt: 'Upside-down portrait of a woman against a metal rail', kind: 'Editorial' },
  { src: '/img/photos/portrait-21.webp', alt: 'Man in round glasses and a black sweater looking at the camera', kind: 'Portrait' },
  { src: '/img/photos/portrait-22.webp', alt: 'Man in a striped suit sitting in tall grass', kind: 'Fashion' },
  { src: '/img/photos/portrait-23.webp', alt: 'Man in a brown jacket leaning on a rock', kind: 'Editorial' },
  { src: '/img/photos/portrait-24.webp', alt: 'Man in a dark blazer and black turtleneck with his eyes closed', kind: 'Portrait' },
  { src: '/img/photos/portrait-25.webp', alt: 'Man in a blue-sleeved sweatshirt standing in dry grass', kind: 'Fashion' },
  { src: '/img/photos/portrait-26.webp', alt: 'Woman in a green off-shoulder top leaning on a wall', kind: 'Fashion' },
  { src: '/img/photos/portrait-27.webp', alt: 'Man in a patterned jacket with face paint, half hidden in tall grass', kind: 'Editorial' },
  { src: '/img/photos/portrait-28.webp', alt: 'Close portrait of a man in round glasses with a shell necklace', kind: 'Portrait' },
  { src: '/img/photos/portrait-29.webp', alt: 'Man in a brown jacket reaching toward the camera', kind: 'Editorial' },
  { src: '/img/photos/portrait-30.webp', alt: 'Man with a silver hoop earring looking to the side in a grey blazer', kind: 'Portrait' },
  { src: '/img/photos/portrait-31.webp', alt: 'Man in a blue sweatshirt sitting in golden grass', kind: 'Fashion' },
  { src: '/img/photos/portrait-32.webp', alt: 'Close portrait of a man\'s jaw and silver cross necklace over a black turtleneck', kind: 'Portrait' },
  { src: '/img/photos/portrait-33.webp', alt: 'Man standing on a grassy hillside in dark trousers', kind: 'Editorial' },
  { src: '/img/photos/portrait-34.webp', alt: 'Man seen from behind on a hillside with his hands clasped', kind: 'Editorial' },
  { src: '/img/photos/portrait-35.webp', alt: 'Woman in a green off-shoulder top sitting by a rustic wall', kind: 'Fashion' },
  { src: '/img/photos/portrait-36.webp', alt: 'Detail of a man\'s hands and rings against a dark jacket', kind: 'Fashion' },
  { src: '/img/photos/portrait-37.webp', alt: 'Black and white portrait of a shirtless man with a chain', kind: 'Portrait' },
  { src: '/img/photos/event-01.webp', alt: 'Performer in an orange jacket under orange stage light', kind: 'Event', print: true },
  { src: '/img/photos/event-02.webp', alt: 'Performer with light beams over an orange LED wall', kind: 'Event' },
  { src: '/img/photos/event-03.webp', alt: 'Artist crouching on stage in a red jacket', kind: 'Event' },
  { src: '/img/photos/event-04.webp', alt: 'Performer in an orange jacket and white vest, smiling', kind: 'Event' },
  { src: '/img/photos/event-05.webp', alt: 'Artist crouching under a white beam of light', kind: 'Event' },
  { src: '/img/photos/event-06.webp', alt: 'Artist in a red jacket singing under red light', kind: 'Event' },
  { src: '/img/photos/event-07.webp', alt: 'Artist on stage under yellow beams and an orange screen', kind: 'Event' },
  { src: '/img/photos/event-08.webp', alt: 'Black and white shot of a rapper with a band behind him', kind: 'Event' },
  { src: '/img/photos/event-09.webp', alt: 'Performer in a pale blue shirt pointing on stage', kind: 'Event' },
  { src: '/img/photos/event-10.webp', alt: 'Artist in a patterned cap performing in red light', kind: 'Event' },
  { src: '/img/photos/event-11.webp', alt: 'Artist performing under yellow stage lights', kind: 'Event' },
  { src: '/img/photos/event-12.webp', alt: 'Artist performing on stage under red light', kind: 'Event' },
  { src: '/img/photos/event-13.webp', alt: 'Dancer in a lilac top mid-move on stage', kind: 'Event' },
  { src: '/img/photos/event-14.webp', alt: 'Performer dancing in green light behind a drum kit', kind: 'Event' },
  { src: '/img/photos/event-15.webp', alt: 'Performer reaching up on stage in green light', kind: 'Event' },
  { src: '/img/photos/event-16.webp', alt: 'Friends smiling in a crowd at a festival', kind: 'Event' },
  { src: '/img/photos/event-17.webp', alt: 'Smiling woman waving at a daytime festival', kind: 'Event' },
];

/** short looping clips: they start when scrolled into view and stay silent */
export interface Motion { video: string; poster: string; w: number; h: number; alt: string }
export const motion: Motion[] = [
  { video: '/video/motion-1.mp4', poster: '/img/posters/motion-1.webp', w: 1080, h: 1920, alt: 'Man in sunglasses resting his chin on his hand' },
  { video: '/video/motion-2.mp4', poster: '/img/posters/motion-2.webp', w: 576, h: 720, alt: 'Man in a red shirt standing on a hillside at sunset' },
  { video: '/video/motion-3.mp4', poster: '/img/posters/motion-3.webp', w: 540, h: 676, alt: 'Black and white portrait of a man seated on a white sheet' },
  { video: '/video/motion-4.mp4', poster: '/img/posters/motion-4.webp', w: 720, h: 1280, alt: 'Person crouching among tropical plants and red flowers' },
  { video: '/video/motion-5.mp4', poster: '/img/posters/motion-5.webp', w: 720, h: 900, alt: 'Woman with long red locs lying on a green floor' },
  { video: '/video/motion-6.mp4', poster: '/img/posters/motion-6.webp', w: 720, h: 900, alt: 'Woman on the phone with a handbag and a bottle of wine' },
  { video: '/video/motion-7.mp4', poster: '/img/posters/motion-7.webp', w: 720, h: 900, alt: 'Black and white shot of a man sitting on a white backdrop' },
  { video: '/video/motion-8.mp4', poster: '/img/posters/motion-8.webp', w: 720, h: 1280, alt: 'Silhouette of a person against a sunset with lens flare' },
];

export const photoCoverage = [
  { name: 'Portraits', kind: 'Studio and on location' },
  { name: 'Editorial and fashion', kind: 'Stories, lookbooks, campaigns' },
  { name: 'Soundcity Fest', kind: 'Live event' },
  { name: 'Trace in the City Campus Tour', kind: 'Live event' },
  { name: 'Weddings and corporate events', kind: 'Event coverage' },
];

export const postServices = [
  { name: 'Editing', text: 'Story, pace and structure for music videos, commercials and short films.' },
  { name: 'Colour grading', text: 'Correction and look development in DaVinci Resolve.' },
  { name: 'Sound', text: 'Soundtrack editing, sync and sound design.' },
  { name: 'Motion graphics and VFX', text: 'Titles, compositing and effects in After Effects.' },
  { name: 'Retouching', text: 'Photo retouching and image manipulation in Photoshop and Lightroom.' },
];

export const grades = [
  { id: 'clean', name: 'Clean' },
  { id: 'log', name: 'Log' },
  { id: 'teal', name: 'Teal and orange' },
  { id: 'film', name: 'Warm film' },
  { id: 'mono', name: 'Black and white' },
] as const;
export type GradeId = (typeof grades)[number]['id'];

export const tools = ['DaVinci Resolve', 'Premiere Pro', 'After Effects', 'Photoshop', 'Lightroom', 'Higgsfield AI'];

export const experience = [
  {
    role: 'Owner, cinematographer and creative director',
    org: 'Topshooter Creatives',
    place: 'Worldwide',
    dates: '2020 to now',
    text: 'Music videos, commercials and AI-powered productions, from concept and pre-production through filming, edit and final delivery.',
  },
  {
    role: 'Portrait, editorial and fashion photographer',
    org: 'Snipe Photography',
    place: '',
    dates: '2017 to now',
    text: 'Portrait, editorial and fashion photography, edited and retouched in-house, alongside event, wedding and corporate coverage including Soundcity Fest and the Trace in the City Campus Tour.',
  },
  {
    role: 'AI content evaluator',
    org: 'Outlier and other platforms',
    place: 'Remote',
    dates: '2026 to now',
    text: 'Evaluating language and multimodal AI models: side-by-side comparisons, fact-checking and prompt testing.',
  },
];

export const collaborators = ['Winnar', 'Carroo', 'Jeriq', 'Leroy Uwaifo'];

export const education = [
  { school: 'Music Business Academy for Africa', course: 'Music Business Training Programme', dates: '2024 to 2025' },
  { school: 'University of Nigeria, Nsukka', course: 'Diploma in Music Education', dates: '2016 to 2019' },
];

export const projectTypes = [
  'Music video',
  'Commercial or ad',
  'AI production',
  'Portrait shoot',
  'Editorial or fashion shoot',
  'Event coverage',
  'Wedding',
  'Editing and colour grading',
  'Something else',
];

/* ---------------------------------------------------------------- */
/* 3D models on the set, and the credit their licences ask for */

const ccby = { licence: 'CC BY 4.0', licenceUrl: 'https://creativecommons.org/licenses/by/4.0/' };
const m = (id: string) => `https://sketchfab.com/3d-models/${id}`;
const a = (id: string) => `https://sketchfab.com/${id}`;
export const modelCredits = [
  { name: 'Cinema camera with simple tripod', author: 'SILVER KEY', authorUrl: a('silver_key_nerd'), source: m('cinema-camera-with-simple-tripod-1268b1dafe1c4aafb25e0d6be044da0b'), ...ccby },
  { name: 'Fresnel LED', author: 'Victor.Ferreira1', authorUrl: a('Victor.Ferreira1'), source: m('fresnel-led-847094878ed64dc2b3917fea856c7b15'), ...ccby },
  { name: 'Studio Softbox Light', author: 'Glowbox 3D', authorUrl: a('glowbox3d'), source: m('studio-softbox-light-69e42ce9306249c2995ff196ab0ed8ad'), ...ccby },
  { name: 'C-Stand', author: 'KilianPohl', authorUrl: a('Kilianpohl91'), source: m('c-stand-a532607fea0d40908302201beff1ad48'), ...ccby },
  { name: 'Clapperboard', author: 'plaggy', authorUrl: a('plaggy'), source: m('cc0-clapperboard-b541acf3a4f040f98b1bbf4137a66d09'), ...ccby },
  { name: 'Gen Director Chair', author: 'dpirag', authorUrl: a('dpirag'), source: m('gen-director-chair-019d6cc2a37744e487da93c37d2ab7e7'), ...ccby },
  { name: 'Vintage projector', author: 'Hana Soojin E Stoffels', authorUrl: a('hanastoffels'), source: m('gap-deco-object-vintage-projector-d6ed3f8ad84b47b5867e2addc3ccf586'), ...ccby },
  { name: 'Mirrorless camera', author: 'polyman Studio', authorUrl: a('Polyman_3D'), source: m('canon-eos-r6-mark-ii-mirrorless-camera-dcc49a84ea3f42ad9abef520b2d013cb'), ...ccby },
  { name: 'Stage Speaker - black', author: 'Sousinho', authorUrl: a('sousinho'), source: m('stage-speaker-black-f3209a6a45b844df92560099f982a508'), ...ccby },
  { name: 'Vintage Microphone', author: 'Klasy', authorUrl: a('Klasy'), source: m('vintage-microphone-a5986b39102f47c5b32b212365dd7276'), ...ccby },
  { name: 'Modern PC Desk Setup', author: 'Fahriyan Fikri Pradana', authorUrl: a('fahriyanfikripradana11'), source: m('modern-pc-desk-setup-3d-model-a02e91614dbe4f15b667ba80244e96a9'), ...ccby },
  { name: 'Photographic film', author: 'Ola.Aleksandra.Wronska', authorUrl: a('Ola.Aleksandra.Wronska'), source: m('photographic-film-4c027ddd16d64191bbbc6dd7374dd880'), ...ccby },
];
