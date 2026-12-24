// Preserve the selected render() source bodies, including clock, alpha, charge UI and blade trail.
// Renderer statistics, cloud visibility and non-character drawing are outside this native host.
export function install({host,main,segment}) {
  const clock = segment(main, 'let dt = clamp((now - last) / 1000, 0, 0.1);', '    let region = area(p.x, p.z, p.y),');
  const position = segment(main, 'const velocity = game.v,', '    clouds.forEach((m, i) => {');
  const effects = segment(main, 'rail?.restoreHero();\n    hero.update(', '    zone.tick(t, dt);');
  const frame = `
  const nativeSimulate = simulate;
  const renderer = {info:{reset:noop}}, contact = new T.Object3D();
  rail.updateUI = noop;
  let acc = 0, ms = 0, last = 0, hour = 0;
  function present(now, before = noop, after = noop) {
    const simulate = (h) => { before(); nativeSimulate(h); after(); };
    ${clock}
    ${position}
    ${effects}
    return { acc, dt, t, paused, contact: contact.visible };
  }
  `;
  return host
    .replace('  captures = new Set();', `  captures = new Set();
  styles = {};
  style = {setProperty: (k,v) => { this.styles[k]=v; }};
  classes = new Set();
  classList = {
    contains: (k) => this.classes.has(k),
    toggle: (k,b) => b ? this.classes.add(k) : this.classes.delete(k),
  };`)
    .replace('  /* CAMERA */', () => '  /* CAMERA */\n' + frame)
    .replace('    simulate,\n    follow,', '    simulate,\n    present,\n    follow,');
}
