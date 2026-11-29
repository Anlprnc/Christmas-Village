export type Mood = 'Classics' | 'Family' | 'Romance' | 'Animated' | 'Laughs'
export type Motif = 'star' | 'bell' | 'house' | 'snowflake' | 'tree' | 'train' | 'heart' | 'moon' | 'gift' | 'candle' | 'ornament' | 'skyline'

export interface Film {
  id: string
  title: string
  year: number
  runtime: string
  moods: Mood[]
  blurb: string
  why: string
  bg: string
  ink: string
  motif: Motif
}

/** The Lumière's December programme: well-loved films, described in our own words. */
export const FILMS: Film[] = [
  {
    id: 'wonderful-life', title: 'It’s a Wonderful Life', year: 1946, runtime: '2h 10m', moods: ['Classics'],
    blurb: 'On the worst night of his life, a small-town man is shown what the world would look like without him.',
    why: 'The film that taught generations that no one is a failure who has friends.', bg: '#172536', ink: '#D6AD69', motif: 'bell',
  },
  {
    id: 'miracle-34th', title: 'Miracle on 34th Street', year: 1947, runtime: '1h 36m', moods: ['Classics', 'Family'],
    blurb: 'A department-store Santa insists he is the real thing, and ends up in court proving it.',
    why: 'Gentle, witty and quietly brave about believing in things.', bg: '#702E32', ink: '#F4F1E9', motif: 'gift',
  },
  {
    id: 'white-christmas', title: 'White Christmas', year: 1954, runtime: '2h', moods: ['Classics', 'Romance'],
    blurb: 'Two song-and-dance men put on a show to save their old general’s snowless Vermont inn.',
    why: 'Technicolor, tap shoes and the most famous wish for snow ever sung.', bg: '#e9dcc4', ink: '#702E32', motif: 'snowflake',
  },
  {
    id: 'muppet-carol', title: 'The Muppet Christmas Carol', year: 1992, runtime: '1h 25m', moods: ['Family', 'Laughs'],
    blurb: 'Dickens’ ghost story told faithfully, with felt, feathers and enormous heart.',
    why: 'Possibly the truest Scrooge on film, and the funniest narrator.', bg: '#14291F', ink: '#F4F1E9', motif: 'candle',
  },
  {
    id: 'home-alone', title: 'Home Alone', year: 1990, runtime: '1h 43m', moods: ['Family', 'Laughs'],
    blurb: 'Accidentally left behind for the holidays, an eight-year-old defends his house from two hapless burglars.',
    why: 'Slapstick with a surprisingly tender heart about family.', bg: '#8c2a30', ink: '#F4F1E9', motif: 'house',
  },
  {
    id: 'elf', title: 'Elf', year: 2003, runtime: '1h 37m', moods: ['Family', 'Laughs'],
    blurb: 'A human raised at the North Pole travels to New York to find his father, and spreads cheer whether it’s wanted or not.',
    why: 'Unembarrassed joy from start to finish.', bg: '#2b4c3d', ink: '#D6AD69', motif: 'star',
  },
  {
    id: 'love-actually', title: 'Love Actually', year: 2003, runtime: '2h 15m', moods: ['Romance', 'Laughs'],
    blurb: 'Ten interwoven London love stories in the five weeks before Christmas.',
    why: 'An ensemble to fight about lovingly every single December.', bg: '#e9dcc4', ink: '#172536', motif: 'heart',
  },
  {
    id: 'the-holiday', title: 'The Holiday', year: 2006, runtime: '2h 16m', moods: ['Romance'],
    blurb: 'Two heartbroken women swap homes for Christmas, one in snowy Surrey, one in sunny Los Angeles.',
    why: 'The cosiest cottage in cinema, and permission to start over.', bg: '#49372C', ink: '#F4F1E9', motif: 'moon',
  },
  {
    id: 'polar-express', title: 'The Polar Express', year: 2004, runtime: '1h 40m', moods: ['Family', 'Animated'],
    blurb: 'On Christmas Eve, a doubting boy boards a mysterious train bound for the North Pole.',
    why: 'A lantern-lit, snow-dusted journey that feels like a dream.', bg: '#172536', ink: '#F4F1E9', motif: 'train',
  },
  {
    id: 'nightmare', title: 'The Nightmare Before Christmas', year: 1993, runtime: '1h 16m', moods: ['Animated', 'Family'],
    blurb: 'The king of Halloween Town discovers Christmas and decides to run it himself, with mixed results.',
    why: 'Handmade stop-motion wonder for both holidays at once.', bg: '#1c1d22', ink: '#D6AD69', motif: 'skyline',
  },
  {
    id: 'arthur', title: 'Arthur Christmas', year: 2011, runtime: '1h 37m', moods: ['Animated', 'Family', 'Laughs'],
    blurb: 'Santa’s clumsy younger son races to deliver a single forgotten present before sunrise.',
    why: 'Fast, funny and secretly very moving about doing the small thing right.', bg: '#702E32', ink: '#D6AD69', motif: 'ornament',
  },
  {
    id: 'klaus', title: 'Klaus', year: 2019, runtime: '1h 36m', moods: ['Animated', 'Family'],
    blurb: 'A spoiled postman, exiled to a frozen island, befriends a reclusive toymaker.',
    why: 'Gorgeous hand-drawn light, and a lovely origin story about kindness.', bg: '#2b3e5c', ink: '#F4F1E9', motif: 'tree',
  },
]

export const MOODS: (Mood | 'All')[] = ['All', 'Classics', 'Family', 'Romance', 'Animated', 'Laughs']
