import SwiftUI
import UniformTypeIdentifiers

@main
struct PocketApp: App {
    var body: some Scene {
        WindowGroup { PocketView() }
    }
}

private struct Export: FileDocument {
    static let readableContentTypes: [UTType] = [.json]
    let data: Data
    init(_ file: StepFile) throws { data = try JSONEncoder().encode(file) }
    init(configuration: ReadConfiguration) throws { throw CocoaError(.fileReadUnsupportedScheme) }
    func fileWrapper(configuration: WriteConfiguration) throws -> FileWrapper {
        FileWrapper(regularFileWithContents: data)
    }
}

private final class Controls: ObservableObject {
    // All strings ship inside the signed bundle. No online translation or tracking.
    static let words = try! Copy.load(Bundle.main.url(forResource: "words", withExtension: "json")!)
    @Published var code = Copy.preferred(Locale.preferredLanguages, supported: Set(words.keys))
    @Published var export: Export?
    @Published var exporting = false
    @Published var saved = false
    @Published var writeError = false

}

private struct PocketView: View {
    @StateObject private var reader = StepReader()
    @StateObject private var controls = Controls()
    @Environment(\.scenePhase) private var phase
    private let ink = Color(red: 0.05, green: 0.24, blue: 0.19)
    private let paper = Color(red: 1, green: 0.98, blue: 0.92)
    private let sun = Color(red: 1, green: 0.78, blue: 0.49)
    private var locale: Locale { Locale(identifier: controls.code + "_IN") }
    private var copy: Copy { Controls.words[controls.code]! }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 20) {
                Menu {
                    ForEach(Controls.words.keys.sorted(), id: \.self) { key in
                        Button(Controls.words[key]!.language) { controls.code = key }
                    }
                } label: {
                    Label(copy.language, systemImage: "globe").font(.headline)
                        .frame(minHeight: 44).padding(.horizontal).background(.white, in: Capsule())
                }
                Text(copy.brand).font(.largeTitle.bold())
                VStack(alignment: .leading, spacing: 14) {
                    Label(copy.today, systemImage: "figure.walk.motion").font(.headline).foregroundStyle(sun)
                    if reader.busy {
                        ProgressView().tint(sun).frame(minHeight: 62)
                    } else if let steps = reader.steps {
                        Text(steps.formatted(.number.locale(locale)))
                            .font(.system(.largeTitle, design: .rounded, weight: .bold))
                            .monospacedDigit().privacySensitive()
                        Text(reader.observed, style: .time).font(.headline)
                        if steps > 100_000 { Text(copy.limit) }
                    } else if reader.source != nil {
                        Text(copy.unavailable).bold()
                    }
                    Text(copy.intro).fixedSize(horizontal: false, vertical: true)
                }
                .padding(22).frame(maxWidth: .infinity, alignment: .leading)
                .foregroundStyle(paper).background(ink, in: RoundedRectangle(cornerRadius: 28))

                if let source = reader.source {
                    Label(source == .motion ? copy.motion : copy.health, systemImage: source == .motion ? "iphone" : "heart")
                    if let steps = reader.steps, (1...100_000).contains(steps) {
                        Text(copy.privacy)
                        action(copy.save, "square.and.arrow.down") {
                            guard let file = StepFile(steps: steps, observed: reader.observed) else {
                                reader.refresh()
                                return
                            }
                            do {
                                controls.writeError = false
                                controls.export = try Export(file)
                                controls.exporting = true
                            } catch { controls.writeError = true }
                        }
                    }
                    if controls.writeError { Text(copy.unavailable) }
                    if controls.saved {
                        Label(copy.saved, systemImage: "checkmark.seal.fill").font(.headline)
                        Link(destination: URL(string: "https://walk-with-amma.vercel.app/#pocket")!) {
                            Label(copy.open, systemImage: "safari").frame(minHeight: 44)
                        }
                    }
                    action(copy.refresh, "arrow.clockwise") { reader.refresh() }.disabled(reader.busy)
                    Button(copy.stop) {
                        reader.stop()
                        controls.export = nil
                        controls.saved = false
                        controls.writeError = false
                    }.frame(maxWidth: .infinity, minHeight: 44)
                } else {
                    action(copy.motion, "iphone") { reader.start(.motion) }
                    #if HEALTH_ACCESS
                    action(copy.health, "heart.fill") { reader.start(.health) }
                    #endif
                    Label(copy.privacy, systemImage: "lock")
                }
            }
            .padding(20).frame(maxWidth: 520)
        }
        .frame(maxWidth: .infinity)
        .foregroundStyle(ink).tint(ink).background(paper.ignoresSafeArea())
        .environment(\.locale, locale)
        .fileExporter(isPresented: $controls.exporting, document: controls.export, contentType: .json,
                      defaultFilename: "amma-steps") { result in
            controls.export = nil
            switch result {
            case .success: controls.saved = true
            case .failure: controls.writeError = true
            }
        }
        .onChange(of: phase) { _, new in
            if new == .active {
                if !Calendar.current.isDateInToday(reader.observed) { controls.saved = false }
                reader.refresh()
            }
        }
        .onReceive(Timer.publish(every: 60, on: .main, in: .common).autoconnect()) { _ in
            if phase == .active && !controls.exporting && !Calendar.current.isDateInToday(reader.observed) {
                controls.saved = false
                reader.refresh()
            }
        }
        .overlay {
            if phase != .active { ink.ignoresSafeArea().overlay(Image(systemName: "figure.walk").foregroundStyle(sun)) }
        }
    }

    private func action(_ label: String, _ icon: String, _ perform: @escaping () -> Void) -> some View {
        Button(action: perform) {
            Label(label, systemImage: icon)
                .font(.headline).multilineTextAlignment(.center).fixedSize(horizontal: false, vertical: true)
                .padding(14).frame(maxWidth: .infinity, minHeight: 54)
                .background(sun, in: RoundedRectangle(cornerRadius: 18))
        }.buttonStyle(.plain)
    }
}
