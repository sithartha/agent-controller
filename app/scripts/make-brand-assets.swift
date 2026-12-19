// Renders the Agent Controller brand mark: the left half is a processor diamond
// and the right half is a Joy-Con controller, joined by one continuous outer contour
// that flows from the diamond's angular edges into the Joy-Con's rounded shell.
// Produces the 1024px app icon, Android adaptive layers, Live Activity mark and
// favicon. Run from app/: swift scripts/make-brand-assets.swift
import AppKit
import CoreGraphics
import Foundation

let root = FileManager.default.currentDirectoryPath
let design: CGFloat = 1024

func color(_ hex: String, alpha: CGFloat = 1) -> CGColor {
  var value: UInt64 = 0
  let cleaned = hex.replacingOccurrences(of: "#", with: "")
  Scanner(string: cleaned).scanHexInt64(&value)
  let r = CGFloat((value >> 16) & 0xff) / 255
  let g = CGFloat((value >> 8) & 0xff) / 255
  let b = CGFloat(value & 0xff) / 255
  return CGColor(colorSpace: CGColorSpaceCreateDeviceRGB(), components: [r, g, b, alpha])!
}

let cyan = color("#7fe4ff")
let blue = color("#5aa9ff")
let violet = color("#9b7bff")
let coral = color("#ff8f6b")
let white = color("#ffffff")

let brandGradient = [cyan, blue, violet, coral]
let brandLocations: [CGFloat] = [0, 0.34, 0.68, 1]

func lerp(_ a: CGPoint, _ b: CGPoint, _ t: CGFloat) -> CGPoint {
  CGPoint(x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t)
}

// MARK: - Emblem geometry

// Shared vertical split. The left half is a diamond processor, the right half is
// a controller; the outline is one closed silhouette so the outer line morphs
// from the diamond's straight 45-degree edges into the controller's curves.
let splitX: CGFloat = 512
let topApex = CGPoint(x: 512, y: 160)
let leftApex = CGPoint(x: 172, y: 500)
let bottomApex = CGPoint(x: 512, y: 840)
let topRadius: CGFloat = 40
let leftRadius: CGFloat = 46
let bottomRadius: CGFloat = 40

let diagonal = CGFloat(0.70710678)

func emblemPath() -> CGPath {
  let path = CGMutablePath()
  let topEnter = CGPoint(x: topApex.x - topRadius * diagonal, y: topApex.y + topRadius * diagonal)
  let topExit = CGPoint(x: topApex.x + topRadius, y: topApex.y)
  let bottomEnter = CGPoint(x: bottomApex.x + 42, y: bottomApex.y - 6)
  let bottomExit = CGPoint(x: bottomApex.x - bottomRadius * diagonal, y: bottomApex.y - bottomRadius * diagonal)
  let leftEnter = CGPoint(x: leftApex.x + leftRadius * diagonal, y: leftApex.y + leftRadius * diagonal)
  let leftExit = CGPoint(x: leftApex.x + leftRadius * diagonal, y: leftApex.y - leftRadius * diagonal)

  // Top apex: rounded corner between the diamond's upper-left edge and the controller's top edge.
  path.move(to: topEnter)
  path.addQuadCurve(to: topExit, control: topApex)

  // Joy-Con half: flat rail-side top, rounded outer corner, slender bowed shell, rounded bottom.
  path.addLine(to: CGPoint(x: 640, y: 160))
  path.addCurve(to: CGPoint(x: 804, y: 300), control1: CGPoint(x: 730, y: 160), control2: CGPoint(x: 798, y: 212))
  path.addCurve(to: CGPoint(x: 824, y: 500), control1: CGPoint(x: 810, y: 360), control2: CGPoint(x: 824, y: 426))
  path.addCurve(to: CGPoint(x: 808, y: 688), control1: CGPoint(x: 824, y: 570), control2: CGPoint(x: 816, y: 636))
  path.addCurve(to: CGPoint(x: 672, y: 834), control1: CGPoint(x: 798, y: 770), control2: CGPoint(x: 756, y: 822))
  path.addCurve(to: bottomEnter, control1: CGPoint(x: 636, y: 840), control2: CGPoint(x: 592, y: 838))

  // Bottom apex: where the controller's bottom edge meets the diamond's lower-left edge.
  path.addQuadCurve(to: bottomExit, control: bottomApex)
  path.addLine(to: leftEnter)

  // Left apex: rounded corner of the processor diamond.
  path.addQuadCurve(to: leftExit, control: leftApex)
  path.addLine(to: topEnter)
  path.closeSubpath()
  return path
}

// Inner half-diamond on the processor side (open at the split line).
func innerChipPath() -> CGPath {
  let path = CGMutablePath()
  let top = CGPoint(x: 512, y: 288)
  let corner = CGPoint(x: 300, y: 500)
  let bottom = CGPoint(x: 512, y: 712)
  let radius: CGFloat = 26
  let enter = CGPoint(x: corner.x + radius * diagonal, y: corner.y - radius * diagonal)
  let exit = CGPoint(x: corner.x + radius * diagonal, y: corner.y + radius * diagonal)
  path.move(to: top)
  path.addLine(to: enter)
  path.addQuadCurve(to: exit, control: corner)
  path.addLine(to: bottom)
  return path
}

// Chip pins along the diamond's two left edges.
func pinPath() -> CGPath {
  let path = CGMutablePath()
  let edgeNormals: [(CGPoint, CGPoint, CGPoint)] = [
    (topApex, leftApex, CGPoint(x: -diagonal, y: -diagonal)),
    (leftApex, bottomApex, CGPoint(x: -diagonal, y: diagonal)),
  ]
  for (start, end, normal) in edgeNormals {
    for fraction in [0.32, 0.5, 0.68] as [CGFloat] {
      let base = lerp(start, end, fraction)
      let from = CGPoint(x: base.x - normal.x * 4, y: base.y - normal.y * 4)
      let to = CGPoint(x: base.x + normal.x * 52, y: base.y + normal.y * 52)
      path.move(to: from)
      path.addLine(to: to)
    }
  }
  return path
}

func corePath() -> CGPath {
  CGPath(ellipseIn: CGRect(x: 512 - 30, y: 500 - 30, width: 60, height: 60), transform: nil)
}

func stickRingPath() -> CGPath {
  CGPath(ellipseIn: CGRect(x: 668 - 42, y: 392 - 42, width: 84, height: 84), transform: nil)
}

func stickCapPath() -> CGPath {
  CGPath(ellipseIn: CGRect(x: 668 - 15, y: 392 - 15, width: 30, height: 30), transform: nil)
}

func buttonPaths() -> [CGPath] {
  let center = CGPoint(x: 702, y: 636)
  let offset: CGFloat = 46
  let radius: CGFloat = 15
  let centers = [
    CGPoint(x: center.x, y: center.y - offset),
    CGPoint(x: center.x + offset, y: center.y),
    CGPoint(x: center.x, y: center.y + offset),
    CGPoint(x: center.x - offset, y: center.y),
  ]
  return centers.map { point in
    CGPath(ellipseIn: CGRect(x: point.x - radius, y: point.y - radius, width: radius * 2, height: radius * 2), transform: nil)
  }
}

func plusPath() -> CGPath {
  let path = CGMutablePath()
  let center = CGPoint(x: 570, y: 296)
  let arm: CGFloat = 20
  path.move(to: CGPoint(x: center.x - arm, y: center.y))
  path.addLine(to: CGPoint(x: center.x + arm, y: center.y))
  path.move(to: CGPoint(x: center.x, y: center.y - arm))
  path.addLine(to: CGPoint(x: center.x, y: center.y + arm))
  return path
}

// MARK: - Drawing helpers

func fillWithGradient(_ ctx: CGContext, _ path: CGPath, alpha: CGFloat = 1, from: CGPoint = CGPoint(x: 160, y: 160), to: CGPoint = CGPoint(x: 870, y: 860)) {
  ctx.saveGState()
  ctx.addPath(path)
  ctx.clip()
  let colors = brandGradient.map { $0.copy(alpha: alpha) ?? $0 }
  let gradient = CGGradient(colorsSpace: CGColorSpaceCreateDeviceRGB(), colors: colors as CFArray, locations: brandLocations)!
  ctx.drawLinearGradient(gradient, start: from, end: to, options: [])
  ctx.restoreGState()
}

func strokeWithGradient(_ ctx: CGContext, _ path: CGPath, width: CGFloat, alpha: CGFloat = 1, from: CGPoint = CGPoint(x: 160, y: 160), to: CGPoint = CGPoint(x: 870, y: 860)) {
  ctx.saveGState()
  ctx.addPath(path)
  ctx.setLineWidth(width)
  ctx.setLineJoin(.round)
  ctx.setLineCap(.round)
  ctx.replacePathWithStrokedPath()
  ctx.clip()
  let colors = brandGradient.map { $0.copy(alpha: alpha) ?? $0 }
  let gradient = CGGradient(colorsSpace: CGColorSpaceCreateDeviceRGB(), colors: colors as CFArray, locations: brandLocations)!
  ctx.drawLinearGradient(gradient, start: from, end: to, options: [])
  ctx.restoreGState()
}

func strokeSolid(_ ctx: CGContext, _ path: CGPath, width: CGFloat, color strokeColor: CGColor) {
  ctx.saveGState()
  ctx.addPath(path)
  ctx.setLineWidth(width)
  ctx.setLineJoin(.round)
  ctx.setLineCap(.round)
  ctx.setStrokeColor(strokeColor)
  ctx.strokePath()
  ctx.restoreGState()
}

func fillSolid(_ ctx: CGContext, _ path: CGPath, color fillColor: CGColor) {
  ctx.saveGState()
  ctx.addPath(path)
  ctx.setFillColor(fillColor)
  ctx.fillPath()
  ctx.restoreGState()
}

func radialGlow(_ ctx: CGContext, center: CGPoint, radius: CGFloat, color glow: CGColor, alpha: CGFloat) {
  let colors = [glow.copy(alpha: alpha) ?? glow, glow.copy(alpha: 0) ?? glow]
  let gradient = CGGradient(colorsSpace: CGColorSpaceCreateDeviceRGB(), colors: colors as CFArray, locations: [0, 1])!
  ctx.drawRadialGradient(gradient, startCenter: center, startRadius: 0, endCenter: center, endRadius: radius, options: [])
}

func drawBackground(_ ctx: CGContext) {
  ctx.saveGState()
  ctx.clip(to: CGRect(x: 0, y: 0, width: design, height: design))
  let base = CGGradient(colorsSpace: CGColorSpaceCreateDeviceRGB(), colors: [color("#060a14"), color("#0c1528"), color("#111a33")] as CFArray, locations: [0, 0.55, 1])!
  ctx.drawLinearGradient(base, start: CGPoint(x: 120, y: 40), end: CGPoint(x: 900, y: 1000), options: [])
  radialGlow(ctx, center: CGPoint(x: 300, y: 260), radius: 560, color: blue, alpha: 0.30)
  radialGlow(ctx, center: CGPoint(x: 760, y: 760), radius: 520, color: violet, alpha: 0.26)
  radialGlow(ctx, center: CGPoint(x: 760, y: 430), radius: 320, color: cyan, alpha: 0.12)
  // Subtle vignette at the corners keeps the center emblem dominant.
  let vignette = CGGradient(colorsSpace: CGColorSpaceCreateDeviceRGB(), colors: [color("#000000", alpha: 0), color("#000000", alpha: 0.34)] as CFArray, locations: [0, 1])!
  ctx.drawRadialGradient(vignette, startCenter: CGPoint(x: 512, y: 512), startRadius: 260, endCenter: CGPoint(x: 512, y: 512), endRadius: 760, options: [.drawsAfterEndLocation])
  ctx.restoreGState()
}

func drawEmblem(_ ctx: CGContext, monochrome: Bool, scale: CGFloat = 1, centerOffset: CGPoint = CGPoint(x: 512, y: 512), emblemCenter: CGPoint = CGPoint(x: 512, y: 506)) {
  ctx.saveGState()
  ctx.translateBy(x: centerOffset.x, y: centerOffset.y)
  ctx.scaleBy(x: scale, y: scale)
  ctx.translateBy(x: -emblemCenter.x, y: -emblemCenter.y)

  let outline = emblemPath()
  let inner = innerChipPath()
  let pins = pinPath()
  let core = corePath()
  let stickRing = stickRingPath()
  let stickCap = stickCapPath()
  let buttons = buttonPaths()
  let plus = plusPath()

  if monochrome {
    strokeSolid(ctx, pins, width: 20, color: white)
    ctx.saveGState()
    ctx.clip(to: CGRect(x: -200, y: 0, width: splitX + 200, height: design))
    fillSolid(ctx, core, color: white)
    ctx.restoreGState()
    strokeSolid(ctx, inner, width: 20, color: white)
    strokeSolid(ctx, outline, width: 32, color: white)
    strokeSolid(ctx, stickRing, width: 16, color: white)
    fillSolid(ctx, stickCap, color: white)
    strokeSolid(ctx, plus, width: 10, color: white)
    for button in buttons {
      fillSolid(ctx, button, color: white)
    }
  } else {
    // Soft glow behind the whole mark.
    ctx.saveGState()
    ctx.setShadow(offset: .zero, blur: 46, color: color("#5aa9ff", alpha: 0.55))
    fillSolid(ctx, outline, color: color("#5aa9ff", alpha: 0.14))
    ctx.restoreGState()

    // One gradient-filled silhouette; the split halves are marked by their details.
    fillWithGradient(ctx, outline, alpha: 0.10)

    // Processor half: pins, inner diamond and the half of the core on the left of the split.
    strokeWithGradient(ctx, pins, width: 20)
    strokeWithGradient(ctx, inner, width: 20, alpha: 0.92)
    ctx.saveGState()
    ctx.clip(to: CGRect(x: -200, y: 0, width: splitX + 200, height: design))
    fillWithGradient(ctx, core, alpha: 0.95)
    ctx.restoreGState()

    // Joy-Con half: analog stick, plus button and the ABXY cluster.
    strokeWithGradient(ctx, stickRing, width: 16, from: CGPoint(x: 600, y: 320), to: CGPoint(x: 740, y: 470))
    fillWithGradient(ctx, stickCap, alpha: 0.95, from: CGPoint(x: 640, y: 360), to: CGPoint(x: 700, y: 430))
    strokeWithGradient(ctx, plus, width: 10, from: CGPoint(x: 540, y: 266), to: CGPoint(x: 606, y: 330))
    for button in buttons {
      fillWithGradient(ctx, button, alpha: 0.95, from: CGPoint(x: 640, y: 580), to: CGPoint(x: 764, y: 696))
    }

    // Continuous outer contour, morphing from diamond edges into the Joy-Con shell.
    strokeWithGradient(ctx, outline, width: 32)
  }
  ctx.restoreGState()
}

func render(size: Int, mode: String) -> Data {
  let space = CGColorSpaceCreateDeviceRGB()
  let ctx = CGContext(
    data: nil,
    width: size,
    height: size,
    bitsPerComponent: 8,
    bytesPerRow: 0,
    space: space,
    bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
  )!
  ctx.interpolationQuality = .high
  ctx.setShouldAntialias(true)
  // Flip to a top-left origin design space.
  let s = CGFloat(size) / design
  ctx.translateBy(x: 0, y: CGFloat(size))
  ctx.scaleBy(x: s, y: -s)

  if mode == "background" {
    drawBackground(ctx)
  } else if mode == "foreground" {
    // Android adaptive foreground: the emblem sits inside the 66% safe zone.
    drawEmblem(ctx, monochrome: false, scale: 0.68, centerOffset: CGPoint(x: 512, y: 512), emblemCenter: CGPoint(x: 512, y: 506))
  } else if mode == "monochrome" {
    drawEmblem(ctx, monochrome: true, scale: 0.68, centerOffset: CGPoint(x: 512, y: 512), emblemCenter: CGPoint(x: 512, y: 506))
  } else if mode == "mark" {
    drawEmblem(ctx, monochrome: false, scale: 0.9, centerOffset: CGPoint(x: 512, y: 512), emblemCenter: CGPoint(x: 512, y: 506))
  } else {
    drawBackground(ctx)
    drawEmblem(ctx, monochrome: false)
  }

  guard let image = ctx.makeImage() else { fatalError("failed to create image") }
  let rep = NSBitmapImageRep(cgImage: image)
  guard let data = rep.representation(using: .png, properties: [:]) else { fatalError("failed to encode png") }
  return data
}

func write(_ relative: String, size: Int, mode: String) {
  let url = URL(fileURLWithPath: "\(root)/\(relative)")
  try? FileManager.default.createDirectory(at: url.deletingLastPathComponent(), withIntermediateDirectories: true)
  let data = render(size: size, mode: mode)
  do {
    try data.write(to: url)
    print("wrote \(relative) (\(data.count) bytes)")
  } catch {
    print("failed to write \(relative): \(error)")
  }
}

write("assets/icon.png", size: 1024, mode: "icon")
write("assets/splash-icon.png", size: 1024, mode: "icon")
write("assets/favicon.png", size: 48, mode: "icon")
write("assets/android-icon-foreground.png", size: 512, mode: "foreground")
write("assets/android-icon-background.png", size: 512, mode: "background")
write("assets/android-icon-monochrome.png", size: 432, mode: "monochrome")
write("assets/liveActivity/oi.png", size: 180, mode: "icon")
write("ios/AgentController/Images.xcassets/AppIcon.appiconset/App-Icon-1024x1024@1x.png", size: 1024, mode: "icon")
if FileManager.default.fileExists(atPath: "\(root)/ios/LiveActivity/Assets.xcassets/oi.imageset") {
  write("ios/LiveActivity/Assets.xcassets/oi.imageset/oi.png", size: 180, mode: "icon")
}
