import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { applyVoiceCommand, parseVoiceCommand } from './commands';
import { initialViewer, zoomIn } from './viewerState';

describe('copilote voice', () => {
  it('zooms in and out by voice', () => {
    const up = applyVoiceCommand(initialViewer(), 'zoom avant');
    assert.equal(up.state.scale, 1.2);
    assert.equal(parseVoiceCommand('zoom arrière').type, 'zoom-out');
    const down = applyVoiceCommand(up.state, 'dézoome');
    assert.equal(down.state.scale, 1);
  });

  it('scrolls down and recenters the signature', () => {
    const scrolled = applyVoiceCommand(initialViewer(), 'défile vers le bas');
    assert.equal(scrolled.state.scroll, 0.25);
    const sign = applyVoiceCommand(initialViewer(), 'Zoom sur la section signature');
    assert.equal(sign.state.focusId, 'signature');
    assert.equal(sign.state.scroll, 1);
    assert.ok(sign.state.scale >= 1.6);
  });

  it('stops zooming once the page is already at the limit', () => {
    let state = initialViewer();
    for (let i = 0; i < 20; i++) state = applyVoiceCommand(state, 'zoom avant').state;
    assert.equal(state.scale, 2.4);
    assert.equal(zoomIn(state), state);
  });

  it('reads the document without moving the view', () => {
    const start = initialViewer();
    const read = applyVoiceCommand(start, 'lis le document');
    assert.equal(read.state.scale, start.scale);
    assert.match(read.say, /signature/i);
  });
});
