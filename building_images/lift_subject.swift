import Foundation
import CoreImage
import Vision
import AppKit

let inputPath = "/Users/naveenreddy/Documents/vinayaka_game/game/images/ChatGPT Image Sep 20, 2026, 01_35_19 PM.png"
let outputPath = "/Users/naveenreddy/Documents/vinayaka_game/game/images/ganesha_rear_cutout.png"

guard let inputImage = CIImage(contentsOf: URL(fileURLWithPath: inputPath)) else {
    print("Failed to load input image")
    exit(1)
}

let request = VNGenerateForegroundInstanceMaskRequest()
let handler = VNImageRequestHandler(ciImage: inputImage, options: [:])

do {
    try handler.perform([request])
    guard let result = request.results?.first else {
        print("No foreground instance found")
        exit(1)
    }

    // Generate mask for all foreground instances
    let maskPixelBuffer = try result.generateMaskedImage(
        ofInstances: result.allInstances,
        from: handler,
        croppedToInstancesExtent: false
    )

    let outputCI = CIImage(cvPixelBuffer: maskPixelBuffer)
    let context = CIContext(options: nil)
    guard let colorSpace = CGColorSpace(name: CGColorSpace.sRGB),
          let pngData = context.pngRepresentation(of: outputCI, format: .RGBA8, colorSpace: colorSpace, options: [:]) else {
        print("Failed to encode PNG")
        exit(1)
    }

    try pngData.write(to: URL(fileURLWithPath: outputPath))
    print("SUCCESS: Cutout saved to \(outputPath)")
} catch {
    print("Error: \(error)")
    exit(1)
}
