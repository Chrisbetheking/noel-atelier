import Foundation
import AVFoundation
import Photos
import AppKit

guard CommandLine.arguments.count == 3 else {
    fputs("Usage: swift scripts/verify-live.swift photo.jpg movie.mov\n", stderr)
    exit(2)
}

let photo = URL(fileURLWithPath: CommandLine.arguments[1])
let movie = URL(fileURLWithPath: CommandLine.arguments[2])
let finished = DispatchSemaphore(value: 0)
var accepted = false

PHLivePhoto.request(withResourceFileURLs: [photo, movie], placeholderImage: nil,
                    targetSize: NSSize(width: 256, height: 256), contentMode: .aspectFit) { live, info in
    if (info[PHLivePhotoInfoIsDegradedKey] as? Bool) == true { return }
    accepted = live != nil
    if let error = info[PHLivePhotoInfoErrorKey] { fputs("\(error)\n", stderr) }
    finished.signal()
}

let deadline = Date(timeIntervalSinceNow: 30)
while finished.wait(timeout: .now()) != .success && Date() < deadline {
    RunLoop.current.run(mode: .default, before: Date(timeIntervalSinceNow: 0.1))
}
print(accepted ? "PhotoKit accepted the resource pair" : "PhotoKit did not accept the resource pair")
exit(accepted ? 0 : 1)
