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
  /** add /img/aduluso.webp and set this to show his photo */
  portrait: '/img/aduluso.webp' as string,
};

export type SceneId = 'ai-prompt' | 'music-videos' | 'commercials' | 'photography' | 'post-production' | 'ar' | 'about' | 'book';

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
    id: 'ai-prompt',
    name: 'AI Prompt Engineer',
    title: 'AI Prompt Engineer',
    slate: 'AI PROMPT ENGINEER',
    lede: 'Prompts and agent workflows that take a brief from idea to finished media, with a person directing every step. His AI films and the sites he has built are here too.',
    description: 'AI prompt engineering, agentic workflows, AI films and websites by Aduluso Nwaobasi of Topshooter Creatives.',
  },
  {
    id: 'music-videos',
    name: 'Music Videos/Visualizers',
    title: 'Music Videos/Visualizers',
    slate: 'MUSIC VIDEOS/VISUALIZERS',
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
    id: 'ar',
    name: 'A&R / Talent / Music Exec',
    title: 'A&R / Talent Manager / Music Exec',
    slate: 'A&R / TALENT / MUSIC EXEC',
    lede: 'Finding artists, shaping projects and running the business around the music.',
    description: 'A&R, talent management and music executive work by Aduluso Nwaobasi: music projects including Foreplay, and artists such as Lekujj, Sahmlowkey and Carroo.',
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

/** AI prompt engineering: how he builds with AI, and the sites he has shipped */
export const promptServices = [
  { name: 'Prompt design and testing', text: 'System prompts, structured outputs and test sets, so a model gives the same quality on the hundredth run as on the first.' },
  { name: 'Agentic workflows', text: 'Chains of AI agents, each with one job (research, script, shot list, generate, review), handing work to the next and to a person for sign-off.' },
  { name: 'Creative production with AI', text: 'Language models plan and write, generative image and video models make the shots, and the cut is finished in DaVinci Resolve and After Effects.' },
  { name: 'Quality checks', text: 'Review steps that compare every output with the brief, flag what drifted, and send it back before a client sees it.' },
];
export const promptSteps = [
  { step: 'Brief', text: 'The goal, audience, references and limits, written down once so every agent works from the same page.' },
  { step: 'Plan', text: 'An agent turns the brief into a treatment, script and shot list, and a person approves it.' },
  { step: 'Generate', text: 'Image and video agents make each shot from the approved plan, keeping characters and looks consistent.' },
  { step: 'Review', text: 'A checking agent scores every shot against the brief. Weak ones go back for another pass.' },
  { step: 'Finish', text: 'Edit, grade, sound and delivery are done by hand, in the formats the client needs.' },
];
export interface BuiltSite { name: string; url: string; text: string }
export const builtSites: BuiltSite[] = [
  { name: 'Tia’s Hair Place', url: 'https://tiashairplace.netlify.app/', text: 'Human-hair wigs, revamps and custom orders, with orders confirmed on WhatsApp.' },
  { name: 'Lowkey Cutz', url: 'https://lowkey-cutz.netlify.app/', text: 'A home-service barber: cuts, colour, locs, twists and scalp care, booked on WhatsApp.' },
  { name: 'Mike’s Sneaks', url: 'https://mike-sneakes.netlify.app/', text: 'New, pre-loved and custom sneakers in Lagos, ordered on WhatsApp.' },
  { name: 'Rain G’s Place', url: 'https://raing.netlify.app/', text: 'A salon and men’s boutique: hair, locs, braids, nails, lashes and clothing, in store or at home.' },
];

/** A&R, talent management and executive work */
export const arProjects = [
  { name: 'Foreplay', role: 'Creative producer, executive producer and director. His own project.' },
];
export const arArtists = ['Lekujj', 'Sahmlowkey', 'Carroo'];
export const arServices = [
  { name: 'A&R', text: 'Finding artists and songs, matching them with producers and directors, and shaping each release.' },
  { name: 'Talent management', text: 'Planning an artist’s releases, shows and content, and handling the people around them.' },
  { name: 'Music executive work', text: 'Budgets, deals and delivery: keeping a project on schedule from first demo to release.' },
  { name: 'Music video and visuals', text: 'Directing and producing the videos and visualizers for the same artists, in house.' },
];

/** one swipeable rail: music video and visualizers together, in playing order */
export const musicVideos: Film[] = [
  { title: 'Miliki', role: 'Visualizer', video: '/video/miliki-1.mp4', poster: '/img/posters/miliki-1.webp', seconds: 28, vertical: true },
  { title: 'Miliki', role: 'Visualizer', video: '/video/miliki-2.mp4', poster: '/img/posters/miliki-2.webp', seconds: 17, vertical: true },
  { role: 'Music video', video: '/video/mv-cut-4.mp4', poster: '/img/posters/mv-cut-4.webp', seconds: 20 },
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
  { role: 'AI film', video: '/video/ai-5.mp4', poster: '/img/posters/ai-5.webp', seconds: 72 },
];

/** AI commercials for Infinity: shown under AI Prompt Engineer and under Commercials and AI */
export const aiCommercials: Film[] = [
  { title: 'Infinity Custard', client: 'Infinity', role: 'AI commercial', video: '/video/infinity-custard.mp4', poster: '/img/posters/infinity-custard.webp', seconds: 31 },
  { title: 'Infinity Foods', client: 'Infinity', role: 'AI commercial', video: '/video/infinity-foods.mp4', poster: '/img/posters/infinity-foods.webp', seconds: 35 },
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

export const photoKinds = ['Editorial', 'Fashion', 'Portrait'] as const;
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
  { src: '/img/photos/editorial-01.webp', alt: 'Man in a blue and grey sweatshirt reaching up in tall dry grass on a hillside', kind: 'Editorial' },
  { src: '/img/photos/editorial-02.webp', alt: 'Man in a blue and grey sweatshirt standing on a grass path under a pale sky', kind: 'Editorial' },
  { src: '/img/photos/editorial-03.webp', alt: 'Man in a blue and grey sweatshirt crouching in tall golden grass', kind: 'Editorial' },
  { src: '/img/photos/editorial-04.webp', alt: 'Man in a blue and grey sweatshirt with arms outstretched against a stormy sky', kind: 'Editorial' },
  { src: '/img/photos/editorial-05.webp', alt: 'Man in a striped suit with jewelled face paint sitting in green grass', kind: 'Editorial' },
  { src: '/img/photos/editorial-06.webp', alt: 'Man in a striped suit and beads with one arm raised in tall green grass', kind: 'Editorial', print: true },
  { src: '/img/photos/editorial-07.webp', alt: 'Man in a striped suit striking a pose in tall green grass', kind: 'Editorial' },
  { src: '/img/photos/editorial-08.webp', alt: 'Man in a striped suit seated in green grass', kind: 'Editorial' },
  { src: '/img/photos/editorial-09.webp', alt: 'Man in a brown jacket leaning on a mound of red earth', kind: 'Editorial' },
  { src: '/img/photos/editorial-10.webp', alt: 'Close-up of a face behind black sunglasses', kind: 'Editorial' },
  { src: '/img/photos/editorial-11.webp', alt: 'Man in a brown jacket peering over a mound of earth', kind: 'Editorial' },
  { src: '/img/photos/editorial-12.webp', alt: 'Man in a brown jacket reaching a hand toward the camera', kind: 'Editorial' },
  { src: '/img/photos/editorial-13.webp', alt: 'Woman with long red locs lying on a tennis court holding a lighter', kind: 'Editorial' },
  { src: '/img/photos/editorial-14.webp', alt: 'Woman with long red locs lying on a court with a wine bottle and a cigarette', kind: 'Editorial', print: true },
  { src: '/img/photos/editorial-15.webp', alt: 'Woman with red locs lying on a court at night beside a bag and a wine bottle', kind: 'Editorial' },
  { src: '/img/photos/editorial-16.webp', alt: 'Woman with red locs spread around her head, holding a cigarette and a wine bottle', kind: 'Editorial' },
  { src: '/img/photos/editorial-17.webp', alt: 'Black and white portrait of a man with a flat-top and a silver chain', kind: 'Editorial' },
  { src: '/img/photos/editorial-18.webp', alt: 'Portrait of a man with a silver chain against a lilac backdrop', kind: 'Editorial', print: true },
  { src: '/img/photos/editorial-19.webp', alt: 'Black and white portrait of a shirtless man with a silver cross chain', kind: 'Editorial' },
  { src: '/img/photos/editorial-20.webp', alt: 'Woman seen from above, upside down, with her head over a metal bar', kind: 'Editorial' },
  { src: '/img/photos/editorial-21.webp', alt: 'Man holding red flowers against his chest in front of a flowering tree', kind: 'Editorial', print: true },
  { src: '/img/photos/editorial-22.webp', alt: 'Shirtless man in black trousers standing on a green hillside', kind: 'Editorial' },
  { src: '/img/photos/editorial-23.webp', alt: 'Man seen from behind on a hillside with his hands clasped behind his back', kind: 'Editorial' },
  { src: '/img/photos/fashion-01.webp', alt: 'Woman in a white blouse with soda cans in her hair against green foliage', kind: 'Fashion', print: true },
  { src: '/img/photos/fashion-02.webp', alt: 'Close-up of a woman with soda cans in her hair and gold eyeliner', kind: 'Fashion' },
  { src: '/img/photos/fashion-03.webp', alt: 'Woman with soda cans in her hair glancing sideways, hand on her shoulder', kind: 'Fashion' },
  { src: '/img/photos/fashion-04.webp', alt: 'Woman with soda cans in her hair looking into the camera, hand on her shoulder', kind: 'Fashion' },
  { src: '/img/photos/fashion-05.webp', alt: 'Man in a camouflage shirt and shorts stepping over rocks by a pond', kind: 'Fashion' },
  { src: '/img/photos/fashion-06.webp', alt: 'Man in a camouflage shirt and shorts holding his white tee, framed by leaves', kind: 'Fashion' },
  { src: '/img/photos/fashion-07.webp', alt: 'Man in a camouflage shirt and shorts walking by a pond', kind: 'Fashion' },
  { src: '/img/photos/fashion-08.webp', alt: 'Woman in white sunglasses and a pink printed headscarf with her hand at her cheek', kind: 'Fashion', print: true },
  { src: '/img/photos/fashion-09.webp', alt: 'Smiling woman in white sunglasses and a printed headscarf', kind: 'Fashion' },
  { src: '/img/photos/fashion-10.webp', alt: 'Two young men in sunglasses, one with a pearl necklace', kind: 'Fashion' },
  { src: '/img/photos/fashion-11.webp', alt: 'Man in a blue ribbed sleeveless top with a silver chain on a grassy slope', kind: 'Fashion' },
  { src: '/img/photos/fashion-12.webp', alt: 'Man in a grey blazer and black turtleneck looking up among palm leaves', kind: 'Fashion' },
  { src: '/img/photos/fashion-13.webp', alt: 'Detail of a silver cross necklace and hoop earring on a black turtleneck', kind: 'Fashion' },
  { src: '/img/photos/fashion-14.webp', alt: 'Detail of a grey blazer, silver rings and a crossed arm', kind: 'Fashion' },
  { src: '/img/photos/fashion-15.webp', alt: 'Two women in Omen tops posed against a pink and red backdrop', kind: 'Fashion' },
  { src: '/img/photos/fashion-16.webp', alt: 'Two women in Omen tops reclining on a grey sofa against red', kind: 'Fashion', print: true },
  { src: '/img/photos/fashion-17.webp', alt: 'Woman in a pink Omen top with glasses and gold braids on a sofa', kind: 'Fashion' },
  { src: '/img/photos/fashion-18.webp', alt: 'Close-up of a pink Omen crop top with a thorn print and beaded necklace', kind: 'Fashion' },
  { src: '/img/photos/fashion-19.webp', alt: 'Two men in Omen shorts and tees against a red and pink studio', kind: 'Fashion', print: true },
  { src: '/img/photos/fashion-20.webp', alt: 'Two men in black Omen jackets leaning against each other in a white studio', kind: 'Fashion' },
  { src: '/img/photos/fashion-21.webp', alt: 'Back of a black denim jacket with red Omen lettering', kind: 'Fashion' },
  { src: '/img/photos/fashion-22.webp', alt: 'Two men in black Omen jackets with pink heart panels', kind: 'Fashion' },
  { src: '/img/photos/fashion-23.webp', alt: 'Two men in black Omen jackets and trousers full length in a white studio', kind: 'Fashion' },
  { src: '/img/photos/fashion-24.webp', alt: 'Woman in a purple Omen hoodie and white earmuffs looking up', kind: 'Fashion' },
  { src: '/img/photos/fashion-25.webp', alt: 'Woman in a purple Omen hoodie and shorts with her head tilted back', kind: 'Fashion' },
  { src: '/img/photos/fashion-26.webp', alt: 'Close-up of a purple Omen zip hoodie with red nails and silver rings', kind: 'Fashion' },
  { src: '/img/photos/fashion-27.webp', alt: 'Back view of purple Omen shorts with white lettering', kind: 'Fashion' },
  { src: '/img/photos/fashion-28.webp', alt: 'Young man in a black Omen vest and cap standing before stacked crates at night', kind: 'Fashion' },
  { src: '/img/photos/portrait-01.webp', alt: 'Man in glasses and a black jumper with a shell necklace, arms folded', kind: 'Portrait' },
  { src: '/img/photos/portrait-02.webp', alt: 'Man in glasses with his chin on his fist and a shell necklace', kind: 'Portrait' },
  { src: '/img/photos/portrait-03.webp', alt: 'Close portrait of a man in glasses with lips parted', kind: 'Portrait' },
  { src: '/img/photos/portrait-04.webp', alt: 'Man in glasses resting his chin on his hand', kind: 'Portrait' },
  { src: '/img/photos/portrait-05.webp', alt: 'Man in a grey blazer with a hoop earring and a cross chain, staring at the camera', kind: 'Portrait', print: true },
  { src: '/img/photos/portrait-06.webp', alt: 'Man in a grey blazer and black turtleneck with a hoop earring', kind: 'Portrait' },
  { src: '/img/photos/portrait-07.webp', alt: 'Man in a grey blazer looking down, hoop earring and cross chain', kind: 'Portrait' },
  { src: '/img/photos/portrait-08.webp', alt: 'Profile of a man in a grey blazer with a hoop earring', kind: 'Portrait' },
  { src: '/img/photos/portrait-09.webp', alt: 'Woman with long braids in a green patterned top leaning on a rail', kind: 'Portrait', print: true },
  { src: '/img/photos/portrait-10.webp', alt: 'Woman in a green patterned top with braids, looking at the camera', kind: 'Portrait' },
  { src: '/img/photos/portrait-11.webp', alt: 'Woman in braids looking back over her shoulder', kind: 'Portrait' },
  { src: '/img/photos/portrait-12.webp', alt: 'Woman in braids seen through a blurred foreground rail', kind: 'Portrait' },
  { src: '/img/photos/portrait-13.webp', alt: 'Woman in a black sequin top with her hair in buns, hand on her chest', kind: 'Portrait' },
  { src: '/img/photos/portrait-14.webp', alt: 'Woman in a black sequin top with her hand in her hair at golden hour', kind: 'Portrait' },
  { src: '/img/photos/portrait-15.webp', alt: 'Woman in a black sequin top and heart pendant looking away', kind: 'Portrait' },
];

/** short looping clips: they start when scrolled into view and stay silent */
export interface Motion { video: string; poster: string; w: number; h: number; alt: string }
export const motion: Motion[] = [
  { video: '/video/cine-1.mp4', poster: '/img/posters/cine-1.webp', w: 720, h: 900, alt: 'Woman with red braids on the phone, a yellow handbag and a wine bottle in front of her' },
  { video: '/video/cine-2.mp4', poster: '/img/posters/cine-2.webp', w: 720, h: 900, alt: 'Woman with long red locs lying on the floor' },
  { video: '/video/cine-3.mp4', poster: '/img/posters/cine-3.webp', w: 1080, h: 1920, alt: 'Man in sunglasses resting his chin on his hand in a dark room' },
  { video: '/video/cine-4.mp4', poster: '/img/posters/cine-4.webp', w: 720, h: 1280, alt: 'Person crouching among tropical plants and red flowers' },
  { video: '/video/cine-5.mp4', poster: '/img/posters/cine-5.webp', w: 540, h: 676, alt: 'Black and white shot of a man in a leather jacket smoking on a white sheet' },
  { video: '/video/cine-6.mp4', poster: '/img/posters/cine-6.webp', w: 720, h: 900, alt: 'Black and white wide shot of a man seated on a white backdrop' },
  { video: '/video/cine-7.mp4', poster: '/img/posters/cine-7.webp', w: 720, h: 1280, alt: 'Silhouette of a person against a sunset with lens flare' },
  { video: '/video/cine-8.mp4', poster: '/img/posters/cine-8.webp', w: 576, h: 720, alt: 'Man in a red shirt standing on a hillside at sunset' },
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

export const collaborators = ['Winnar', 'Carroo', 'Jeriq', 'Leroy Uwaifo', 'Lekujj', 'Sahmlowkey'];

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
  { name: 'Mirrorless camera', author: 'polyman Studio', authorUrl: a('Polyman_3D'), source: m('canon-eos-r6-mark-ii-mirrorless-camera-dcc49a84ea3f42ad9abef520b2d013cb'), ...ccby },
  { name: 'Stage Speaker - black', author: 'Sousinho', authorUrl: a('sousinho'), source: m('stage-speaker-black-f3209a6a45b844df92560099f982a508'), ...ccby },
  { name: 'Vintage Microphone', author: 'Klasy', authorUrl: a('Klasy'), source: m('vintage-microphone-a5986b39102f47c5b32b212365dd7276'), ...ccby },
  { name: 'Modern PC Desk Setup', author: 'Fahriyan Fikri Pradana', authorUrl: a('fahriyanfikripradana11'), source: m('modern-pc-desk-setup-3d-model-a02e91614dbe4f15b667ba80244e96a9'), ...ccby },
  { name: 'Work Desk (Meja Belajar)', author: 'henrysetyawan42', authorUrl: a('henrysetyawan42'), source: m('work-desk-meja-belajar-4c4d72de19354c69b02d76379c54d0b2'), ...ccby },
  { name: 'Low-Poly curved Gaming Monitor', author: 'FrieDev', authorUrl: a('FrieDev'), source: m('low-poly-curved-gaming-monitor-1cd647c8621b4c67946a6448a2b5b09c'), ...ccby },
  { name: 'Ergonomic mesh office chair', author: 'guillaumecrz', authorUrl: a('guillaumecrz'), source: m('ergonomic-mesh-office-chair-cd5ef0305d8545dd8cd934ebb99cf7d5'), ...ccby },
  { name: 'Mechanical Keyboard - Aesthetic', author: 'M.Reslan', authorUrl: a('mreslan'), source: m('mechanical-keyboard-aesthetic-44bb12d306864e2cb4256a61d4168942'), ...ccby },
  { name: 'PC Mouse type-R', author: 'rubykamen', authorUrl: a('rubykamen'), source: m('pc-mouse-type-r-b782768a5ec1453fb2587bd9d82aaf7e'), ...ccby },
];
