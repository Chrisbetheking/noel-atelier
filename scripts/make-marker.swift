import Foundation
import AVFoundation
import CoreMedia

let destination = URL(fileURLWithPath: CommandLine.arguments[1])
guard !FileManager.default.fileExists(atPath: destination.path) else { fatalError("Output already exists") }
let writer = try AVAssetWriter(outputURL: destination, fileType: .mov)
let spec: [String: Any] = [
    kCMMetadataFormatDescriptionMetadataSpecificationKey_Identifier as String: "mdta/com.apple.quicktime.still-image-time",
    kCMMetadataFormatDescriptionMetadataSpecificationKey_DataType as String: "com.apple.metadata.datatype.int8"
]
var description: CMMetadataFormatDescription?
let status = CMMetadataFormatDescriptionCreateWithMetadataSpecifications(
    allocator: kCFAllocatorDefault, metadataType: kCMMetadataFormatType_Boxed,
    metadataSpecifications: [spec] as CFArray, formatDescriptionOut: &description
)
guard status == noErr, let description else { fatalError("format") }
let input = AVAssetWriterInput(mediaType: .metadata, outputSettings: nil, sourceFormatHint: description)
let adaptor = AVAssetWriterInputMetadataAdaptor(assetWriterInput: input)
guard writer.canAdd(input) else { fatalError("input") }
writer.add(input)
guard writer.startWriting() else { fatalError("\(String(describing: writer.error))") }
writer.startSession(atSourceTime: .zero)
let item = AVMutableMetadataItem()
item.keySpace = .quickTimeMetadata
item.key = "com.apple.quicktime.still-image-time" as NSString
item.value = 0 as NSNumber
item.dataType = "com.apple.metadata.datatype.int8"
let group = AVTimedMetadataGroup(items: [item], timeRange: CMTimeRange(
    start: CMTime(value: 900, timescale: 600), duration: CMTime(value: 1, timescale: 600)
))
guard adaptor.append(group) else { fatalError("append \(String(describing: writer.error))") }
input.markAsFinished()
let done = DispatchSemaphore(value: 0)
writer.finishWriting { done.signal() }
done.wait()
guard writer.status == .completed else { fatalError("finish \(String(describing: writer.error))") }
print(destination.path)
