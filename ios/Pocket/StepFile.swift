import Foundation

struct StepFile: Encodable {
    let format = "amma-steps-1"
    let date: String
    let steps: Int

    static func localDay(_ instant: Date, in zone: TimeZone = .current) -> String {
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = zone
        let p = calendar.dateComponents([.year, .month, .day], from: instant)
        return String(format: "%04d-%02d-%02d", p.year!, p.month!, p.day!)
    }

    init?(steps: Int, observed: Date, now: Date = Date(), zone: TimeZone = .current) {
        let day = Self.localDay(observed, in: zone)
        guard (1...100_000).contains(steps), day == Self.localDay(now, in: zone) else { return nil }
        self.steps = steps
        self.date = day
    }
}

struct Copy: Decodable {
    let language, brand, today, intro, motion, health, refresh, stop: String
    let privacy, save, saved, open, unavailable, limit: String

    static func load(_ url: URL) throws -> [String: Copy] {
        try JSONDecoder().decode([String: Copy].self, from: Data(contentsOf: url))
    }

    static func preferred(_ languages: [String], supported: Set<String>) -> String {
        for tag in languages {
            if let code = tag.split(whereSeparator: { $0 == "-" || $0 == "_" }).first,
               supported.contains(String(code)) { return String(code) }
        }
        return "en"
    }
}
