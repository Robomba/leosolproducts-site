// Demos offered through the "comment gumption lmao" funnel.
//
// Each key is the slug in the link Ro DMs to commenters: léosol.com/demo/<slug>
// To add songs:
//   1. Put the audio files in /demo-files/ (mp3 or m4a, keep each under ~10 MB).
//   2. List them under `tracks` (title + site path of the file).
//   3. Set `live: true` when it should start working.
//
// File paths are only handed out after someone enters their email,
// so they are never written into the public page itself.
module.exports = {
  // léosol.com/demo/gumption  (fans comment "gumption lmao")
  gumption: {
    live: false, // flip to true once the files below are in demo-files/
    title: 'Léo Sol demos',
    blurb: '',
    tracks: [
      { title: 'Not A Leo', file: '/demo-files/not-a-leo.mp3' },
      { title: 'Circles', file: '/demo-files/circles.mp3' },
      { title: 'Stolen Art: Her World', file: '/demo-files/stolen-art-her-world.mp3' },
      { title: 'Contemporary Clown', file: '/demo-files/contemporary-clown.mp3' },
    ],
  },
};
