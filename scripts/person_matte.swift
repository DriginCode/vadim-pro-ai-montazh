// Claude, 09.12.2026 — маска человека по кадрам видео (Apple Vision, локально, бесплатно).
// person_matte <видео> <W> <H>  → в stdout сырые кадры gray8 W×H (255 = человек). Дальше ffmpeg.
import Foundation
import AVFoundation
import Vision
import CoreImage

let args = CommandLine.arguments
let url = URL(fileURLWithPath: args[1]); let W = Int(args[2])!, H = Int(args[3])!
let asset = AVURLAsset(url: url)
let sem = DispatchSemaphore(value: 0)
var track: AVAssetTrack!
asset.loadTracks(withMediaType: .video) { t, _ in track = t?.first; sem.signal() }
sem.wait()
let reader = try! AVAssetReader(asset: asset)
let out = AVAssetReaderTrackOutput(track: track, outputSettings: [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA])
reader.add(out); reader.startReading()
let ctx = CIContext(options: [.useSoftwareRenderer: false])
let req = VNGeneratePersonSegmentationRequest()
req.qualityLevel = .accurate
req.outputPixelFormat = kCVPixelFormatType_OneComponent8
var buf = [UInt8](repeating: 0, count: W * H)
let cs = CGColorSpaceCreateDeviceGray()
var n = 0
while let sb = out.copyNextSampleBuffer(), let pb = CMSampleBufferGetImageBuffer(sb) {
    try? VNImageRequestHandler(cvPixelBuffer: pb, options: [:]).perform([req])
    if let m = req.results?.first?.pixelBuffer {
        var ci = CIImage(cvPixelBuffer: m)
        ci = ci.transformed(by: CGAffineTransform(scaleX: CGFloat(W) / ci.extent.width, y: CGFloat(H) / ci.extent.height))
        ctx.render(ci, toBitmap: &buf, rowBytes: W, bounds: CGRect(x: 0, y: 0, width: W, height: H), format: .L8, colorSpace: cs)
    }
    buf.withUnsafeBufferPointer { FileHandle.standardOutput.write(Data(buffer: $0)) }
    n += 1
}
FileHandle.standardError.write("кадров: \(n)\n".data(using: .utf8)!)
