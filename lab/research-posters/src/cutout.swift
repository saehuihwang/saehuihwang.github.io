// usage: swift cutout.swift in.png out.png x y w h
// Crops the input, lifts the foreground subject with Vision, writes a PNG with alpha.
import Foundation
import Vision
import CoreImage
import AppKit

let a = CommandLine.arguments
let inURL = URL(fileURLWithPath: a[1]), outURL = URL(fileURLWithPath: a[2])
var img = CIImage(contentsOf: inURL)!
if a.count >= 7 {
  let x = Double(a[3])!, y = Double(a[4])!, w = Double(a[5])!, h = Double(a[6])!
  let H = img.extent.height
  img = img.cropped(to: CGRect(x: x, y: H - y - h, width: w, height: h))
  img = img.transformed(by: CGAffineTransform(translationX: -x, y: -(H - y - h)))
}
let ctx = CIContext()
let cg = ctx.createCGImage(img, from: img.extent)!
let req = VNGenerateForegroundInstanceMaskRequest()
let handler = VNImageRequestHandler(cgImage: cg, options: [:])
try handler.perform([req])
guard let res = req.results?.first else { print("no subject"); exit(1) }
let buf = try res.generateMaskedImage(ofInstances: res.allInstances, from: handler, croppedToInstancesExtent: true)
let out = CIImage(cvPixelBuffer: buf)
let cs = CGColorSpace(name: CGColorSpace.sRGB)!
try ctx.writePNGRepresentation(of: out, to: outURL, format: .RGBA8, colorSpace: cs)
print("ok", out.extent.size, "instances", res.allInstances.count)
