import Foundation

let instant = ISO8601DateFormatter().date(from: "2026-12-27T18:29:59Z")!
let india = TimeZone(identifier: "Asia/Kolkata")!
let next = instant.addingTimeInterval(1)
precondition(StepFile.localDay(instant, in: india) == "2026-12-27")
precondition(StepFile.localDay(next, in: india) == "2026-12-28")
precondition(StepFile.localDay(next, in: TimeZone(identifier: "America/New_York")!) == "2026-12-27")
precondition(StepFile(steps: 123, observed: instant, now: next, zone: india) == nil)
for count in [-1, 0, 100_001] {
    precondition(StepFile(steps: count, observed: instant, now: instant, zone: india) == nil)
}
let copy = try Copy.load(URL(fileURLWithPath: "Pocket/words.json"))
let languages = Set(copy.keys)
precondition(languages == Set(["en", "ta", "hi", "te", "kn", "ml", "mr", "bn", "pa", "gu", "or"]))
precondition(Copy.preferred(["fr-FR", "ta-IN"], supported: languages) == "ta")
precondition(Copy.preferred(["es"], supported: languages) == "en")
for (_, words) in copy {
    for (_, value) in Mirror(reflecting: words).children { precondition(!(value as! String).isEmpty) }
}
for count in [1, 719, 100_000] {
    let file = StepFile(steps: count, observed: instant, now: instant, zone: india)!
    let bytes = try JSONEncoder().encode(file)
    precondition(bytes.count <= 192)
    print(String(decoding: bytes, as: UTF8.self))
}
