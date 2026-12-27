import { HEIRS, pieceOf, type Stage } from './shapes'
import { PART, STRIDE, type Coat } from './strands'

/** Strands handled before the page gets a turn. */
const PAUSE_EVERY = 12_000

type Pausing<T> = Generator<void, T>

/** Spreads every piece of a shape over the same square, so pieces overlap instead of standing side by side. */
function* spread(shape: Coat, stage: Stage): Pausing<Float32Array> {
  const boxes: { left: number; right: number; low: number; high: number }[] = []
  const count = shape.length / STRIDE
  const pieces = new Uint8Array(count)
  for (let i = 0; i < count; i++) {
    const x = shape[i * STRIDE + PART.root]
    const y = shape[i * STRIDE + PART.root + 1]
    const box = (boxes[(pieces[i] = pieceOf(stage, shape, i * STRIDE))] ??= { left: x, right: x, low: y, high: y })
    box.left = Math.min(box.left, x)
    box.right = Math.max(box.right, x)
    box.low = Math.min(box.low, y)
    box.high = Math.max(box.high, y)
    if (i % PAUSE_EVERY === 0) yield
  }
  const places = new Float32Array(count * 2)
  for (let i = 0; i < count; i++) {
    const x = shape[i * STRIDE + PART.root]
    const y = shape[i * STRIDE + PART.root + 1]
    const { left, right, low, high } = boxes[pieces[i]]
    places[i * 2] = (x - left) / (right - left || 1)
    places[i * 2 + 1] = (y - low) / (high - low || 1)
    if (i % PAUSE_EVERY === 0) yield
  }
  return places
}

/** Moves the strands that pass the test to the front and returns how many there are. */
function* passFirst(ids: Uint32Array, shape: Coat, test: (coat: Coat, at: number) => boolean): Pausing<number> {
  let front = 0
  let back = ids.length
  for (let i = 0; i < ids.length; i++) {
    ids[test(shape, i * STRIDE) ? front++ : --back] = i
    if (i % PAUSE_EVERY === 0) yield
  }
  return front
}

/** Reorders part of `ids` so the strands before `middle` stand lower along one axis than those after it. */
function halve(ids: Uint32Array, places: Float32Array, from: number, to: number, middle: number, axis: 0 | 1) {
  let low = from
  let high = to - 1
  while (low < high) {
    const pivot = places[ids[(low + high) >> 1] * 2 + axis]
    let i = low
    let j = high
    while (i <= j) {
      while (places[ids[i] * 2 + axis] < pivot) i++
      while (places[ids[j] * 2 + axis] > pivot) j--
      if (i > j) break
      const held = ids[i]
      ids[i++] = ids[j]
      ids[j--] = held
    }
    // The middle is on one side of the pivot, so only that side has to be divided further.
    if (middle <= j) high = j
    else if (middle >= i) low = i
    else return
  }
}

/**
 * Says which strand of `before` each strand of `after` should come from.
 * It halves both shapes along x and y in turn, so strands that stand together travel together.
 */
export function* pair(before: Coat, after: Coat, from: Stage, to: Stage): Pausing<Uint32Array> {
  const count = before.length / STRIDE
  const placesBefore = yield* spread(before, from)
  const placesAfter = yield* spread(after, to)
  const idsBefore = Uint32Array.from({ length: count }, (_, i) => i)
  const idsAfter = Uint32Array.from(idsBefore)

  const stack: [from: number, to: number, axis: 0 | 1][] = [[0, count, 0]]
  const heirs = HEIRS[to]
  if (heirs) {
    yield* passFirst(idsBefore, before, heirs[0])
    const cut = yield* passFirst(idsAfter, after, heirs[1])
    stack.splice(0, 1, [0, cut, 0], [cut, count, 0])
  }

  let handled = 0
  while (stack.length) {
    const [low, high, axis] = stack.pop()!
    if (high - low < 16) continue
    const middle = (low + high) >> 1
    halve(idsBefore, placesBefore, low, high, middle, axis)
    halve(idsAfter, placesAfter, low, high, middle, axis)
    const next = axis ? 0 : 1
    stack.push([low, middle, next], [middle, high, next])
    if ((handled += high - low) > PAUSE_EVERY * 4) {
      handled = 0
      yield
    }
  }

  const source = new Uint32Array(count)
  for (let i = 0; i < count; i++) source[idsAfter[i]] = idsBefore[i]
  return source
}
