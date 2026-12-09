import AppKit
let output = CommandLine.arguments[1]
let image = NSImage(size: NSSize(width: 1024, height: 1024))
image.lockFocus()
let box = NSBezierPath(roundedRect: NSRect(x: 24, y: 24, width: 976, height: 976), xRadius: 210, yRadius: 210)
NSGradient(starting: NSColor(calibratedRed: 0.55, green: 0.035, blue: 0.10, alpha: 1), ending: NSColor(calibratedRed: 0.18, green: 0.03, blue: 0.09, alpha: 1))!.draw(in: box, angle: -45)
let gold = NSColor(calibratedRed: 1, green: 0.81, blue: 0.40, alpha: 1)
gold.setFill()
NSBezierPath(roundedRect: NSRect(x: 270, y: 430, width: 484, height: 310), xRadius: 28, yRadius: 28).fill()
NSBezierPath(roundedRect: NSRect(x: 244, y: 708, width: 536, height: 70), xRadius: 17, yRadius: 17).fill()
NSColor(calibratedRed: 0.55, green: 0.035, blue: 0.10, alpha: 1).setFill()
NSBezierPath(rect: NSRect(x: 478, y: 430, width: 68, height: 348)).fill()
gold.setStroke()
for x in [CGFloat(412), CGFloat(552)] {
 let bow=NSBezierPath(ovalIn: NSRect(x:x,y:775,width:90,height:72));bow.lineWidth=27;bow.stroke()
}
let paragraph=NSMutableParagraphStyle();paragraph.alignment = .center
"SANTA HQ".draw(in:NSRect(x:80,y:203,width:864,height:145),withAttributes:[.font:NSFont.systemFont(ofSize:112,weight:.heavy),.foregroundColor:gold,.paragraphStyle:paragraph])
image.unlockFocus()
let bitmap=NSBitmapImageRep(data:image.tiffRepresentation!)!
try bitmap.representation(using:.png,properties:[:])!.write(to:URL(fileURLWithPath:output))
