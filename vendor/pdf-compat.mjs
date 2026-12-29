// PDF.js 6 runs in both the page and a module worker. Each has its own built-ins.
// Keep these fallbacks local to the PDF entry points and leave native methods intact.
function provide(target, name, value) {
  if (typeof target[name] !== 'function') {
    Object.defineProperty(target, name, { value, configurable: true, writable: true })
  }
}

provide(Promise, 'withResolvers', function () {
  let resolve, reject
  const promise = new this((accept, fail) => {
    resolve = accept
    reject = fail
  })
  return { promise, resolve, reject }
})
provide(Promise, 'try', function (callback, ...args) {
  return new this((resolve) => resolve(callback(...args)))
})
provide(URL, 'parse', (url, base) => {
  try {
    return new URL(url, base)
  } catch {
    return null
  }
})
provide(Object, 'hasOwn', (object, key) => Object.prototype.hasOwnProperty.call(object, key))
for (const collection of [Map, WeakMap]) {
  provide(collection.prototype, 'getOrInsertComputed', function (key, create) {
    if (this.has(key)) return this.get(key)
    const value = create(key)
    this.set(key, value)
    return value
  })
  provide(collection.prototype, 'getOrInsert', function (key, value) {
    return this.getOrInsertComputed(key, () => value)
  })
}

// PDF.js accesses Iterator.prototype on import, before opening the first page.
if (typeof globalThis.Iterator !== 'function') {
  const Iterator = function () {
    throw new TypeError('Iterator is abstract')
  }
  Iterator.prototype = Object.getPrototypeOf(Object.getPrototypeOf([][Symbol.iterator]()))
  provide(globalThis, 'Iterator', Iterator)
}
provide(Iterator.prototype, 'join', function (separator) {
  return Array.from(this).join(separator)
})
provide(Iterator.prototype, 'find', function (test) {
  let index = 0
  for (const value of this) if (test(value, index++)) return value
})
provide(Iterator.prototype, 'some', function (test) {
  let index = 0
  for (const value of this) if (test(value, index++)) return true
  return false
})

// The document fingerprint and embedded font tables use these APIs.
provide(Uint8Array.prototype, 'toHex', function () {
  let result = ''
  for (const byte of this) result += byte.toString(16).padStart(2, '0')
  return result
})
provide(ArrayBuffer.prototype, 'transferToFixedLength', function (size = this.byteLength) {
  const result = new ArrayBuffer(size)
  new Uint8Array(result).set(new Uint8Array(this, 0, Math.min(size, this.byteLength)))
  if (typeof structuredClone === 'function') structuredClone(null, { transfer: [this] })
  return result
})
provide(Math, 'sumPrecise', (values) => {
  // PDF.js sums integer lengths and font metrics.
  let total = 0
  for (const value of values) total += value
  return total
})
for (const type of [Response, Blob]) {
  provide(type.prototype, 'bytes', async function () {
    return new Uint8Array(await this.arrayBuffer())
  })
}
