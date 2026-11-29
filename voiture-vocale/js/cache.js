(function (root) {
  var memory = { contacts: [], messages: [], ready: false };

  function preload(state) {
    memory.contacts = (state.contacts || []).map(function (c) { return c; });
    memory.messages = (state.outbox || []).map(function (m) {
      return { channel: m.channel, text: String(m.text || "").slice(0, 500) };
    });
    memory.ready = true;
    return memory;
  }

  function schedule(state, done) {
    var run = function () { done(preload(state)); };
    if (typeof root.requestIdleCallback === "function") root.requestIdleCallback(run);
    else root.setTimeout(run, 40);
  }

  root.Voiture = root.Voiture || {};
  root.Voiture.cache = { preload: preload, schedule: schedule, memory: memory };
})(typeof window !== "undefined" ? window : globalThis);
