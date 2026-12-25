if (typeof global.fetch === 'undefined') {
  global.fetch = jest.fn(() =>
    Promise.resolve({
      ok: true,
      json: () => Promise.resolve({}),
    })
  );
}
if (typeof global.Response === 'undefined') {
  global.Response = class Response {};
}
if (typeof global.Request === 'undefined') {
  global.Request = class Request {};
}
if (typeof global.Headers === 'undefined') {
  global.Headers = class Headers {};
}
