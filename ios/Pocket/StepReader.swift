import Foundation
import Combine
import CoreMotion
#if HEALTH_ACCESS
import HealthKit
#endif

@MainActor
final class StepReader: ObservableObject {
    enum Source {
        case motion
        #if HEALTH_ACCESS
        case health
        #endif
    }
    @Published private(set) var source: Source?
    @Published private(set) var steps: Int?
    @Published private(set) var busy = false
    @Published private(set) var observed = Date()
    private var request = UUID()
    private let pedometer = CMPedometer()
    #if HEALTH_ACCESS
    private let store = HKHealthStore()
    #endif

    func stop() {
        request = UUID() // Ignore callbacks from an earlier walk or a permission dialog.
        source = nil
        busy = false
        steps = nil
    }

    func start(_ choice: Source) {
        stop()
        source = choice
        #if HEALTH_ACCESS
        if choice == .health {
            guard HKHealthStore.isHealthDataAvailable() else { return }
            busy = true
            let token = request
            store.requestAuthorization(toShare: nil, read: [HKQuantityType(.stepCount)]) { [weak self] ok, _ in
                Task { @MainActor in
                    guard let self, self.request == token else { return }
                    self.busy = false
                    // A completed permission sheet does not prove read access.
                    if ok { self.refresh() }
                }
            }
            return
        }
        #endif
        refresh()
    }

    func refresh() {
        guard let source, !busy else { return }
        let now = Date()
        let start = Calendar.current.startOfDay(for: now)
        let token = UUID()
        request = token
        busy = true
        steps = nil
        let finish: @Sendable (Int?) -> Void = { [weak self] count in
            Task { @MainActor in
                guard let self, self.request == token else { return }
                self.busy = false
                guard Calendar.current.isDateInToday(now) else { self.refresh(); return }
                self.observed = now
                self.steps = count
            }
        }
        switch source {
        case .motion:
            guard CMPedometer.isStepCountingAvailable() else { finish(nil); return }
            pedometer.queryPedometerData(from: start, to: now) { data, error in
                finish(error == nil ? data?.numberOfSteps.intValue : nil)
            }
        #if HEALTH_ACCESS
        case .health:
            guard HKHealthStore.isHealthDataAvailable() else { finish(nil); return }
            let samples = HKQuery.predicateForSamples(withStart: start, end: now, options: .strictStartDate)
            let query = HKStatisticsQuery(quantityType: HKQuantityType(.stepCount),
                                          quantitySamplePredicate: samples, options: .cumulativeSum) { _, result, error in
                guard error == nil, let total = result?.sumQuantity()?.doubleValue(for: .count()),
                      total.isFinite, (0...Double(Int32.max)).contains(total) else { finish(nil); return }
                finish(Int(total))
            }
            store.execute(query)
        #endif
        }
    }
}
