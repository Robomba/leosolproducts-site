// Demos offered through the "comment XYZ for a demo" funnel.
//
// Each key is the slug in the link Ro DMs to commenters: léosol.com/demo/<slug>
// To add a demo:
//   1. Put the audio file in /demo-files/ (mp3 or m4a, keep it under ~10 MB).
//   2. Add an entry below. `file` is the site path of that audio file.
//   3. Set `live: true` when it should start working.
//
// The audio path is only handed out after someone enters their email,
// so it is never written into the public page itself.
module.exports = {
  // Example (not live): léosol.com/demo/example
  example: {
    live: false,
    title: 'Untitled demo',
    blurb: 'A rough idea from the notes app. Not finished, not mixed, just the feeling.',
    file: '/demo-files/example.mp3',
  },
};
