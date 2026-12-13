// LocalPassFlowView.swift — Arenza
// Demo of the Arenza Local Pass: claim, issue, add to Wallet, show at the counter,
// staff confirms. Preview only: nothing here is a signed Apple Wallet pass.

import SwiftUI
import CoreImage.CIFilterBuiltins

struct LocalPassFlowView: View {
    @AppStorage("arenza_local_pass_step") private var step: Int = 0
    @AppStorage("arenza_local_pass_id") private var passId: String = ""
    @AppStorage("arenza_local_pass_points_v2") private var points: Int = 10
    @AppStorage("arenza_local_pass_used") private var used: Bool = false
    @State private var toast: String? = nil

    private let offerBiz = "Rooftop Gardens"
    private let offerText = "Free appetizer with any entree"
    private let labels = ["Claim", "Issue", "Add", "Show", "Confirm"]

    private var memberLabel: String { "Member \(String(passId.prefix(4)))" }
    private var token: String {
        "ARZP1.\(passId).\(String(String(passId.reversed()).prefix(8)).lowercased())"
    }

    var body: some View {
        VStack(spacing: 10) {
            stepBar
            content
            Text("The code on the pass holds only a random ID. Points come only from purchases staff confirm, 1 point per dollar. The 10 starter points are progress, never money off.")
                .font(.system(size: 9)).foregroundColor(Color(arenza: "#4a5568"))
                .frame(maxWidth: .infinity, alignment: .leading)
            if let t = toast {
                Text(t).font(.system(size: 11, weight: .heavy)).foregroundColor(.white)
                    .padding(.horizontal, 12).padding(.vertical, 5)
                    .background(Color(arenza: "#22c55e")).clipShape(Capsule())
            }
        }
        .onAppear { if passId.isEmpty { passId = Self.randomId(10) } }
    }

    // MARK: Step bar
    private var stepBar: some View {
        HStack(spacing: 3) {
            ForEach(0..<5, id: \.self) { i in
                let active = min(step, 4) == i
                let done = step > i
                VStack(spacing: 3) {
                    RoundedRectangle(cornerRadius: 2)
                        .fill(active || done ? Color(arenza: "#ff6b35") : Color.white.opacity(0.1))
                        .frame(height: 4).opacity(done ? 0.6 : 1)
                    Text("\(i + 1) \(labels[i])")
                        .font(.system(size: 8, weight: .bold))
                        .foregroundColor(active ? .white : Color(arenza: "#8892b0"))
                }.frame(maxWidth: .infinity)
            }
        }
    }

    // MARK: Steps
    @ViewBuilder private var content: some View {
        switch step {
        case 0:
            card {
                caption("Step 1 · Claim")
                Text(offerText).font(.system(size: 13, weight: .heavy)).foregroundColor(.white)
                Text("\(offerBiz) · Show it at the counter to use it")
                    .font(.system(size: 10)).foregroundColor(Color(arenza: "#8892b0"))
                action("Claim offer", "#ff6b35") { step = 1 }
            }
        case 1:
            card {
                caption("Step 1 · Verify it is you")
                Text("Sign in once so your pass can be restored on a new phone.")
                    .font(.system(size: 11)).foregroundColor(.white)
                action("Continue with Apple", "#000000") { step = 2 }
                action("Use a phone code", "#1a1e2a") { step = 2 }
                Text("Demo: either choice continues.")
                    .font(.system(size: 9)).foregroundColor(Color(arenza: "#4a5568"))
            }
        case 2:
            VStack(spacing: 8) {
                caption("Step 2 · Your pass is ready")
                passCard(big: false)
                action("Add to Apple Wallet", "#000000") { step = 3; flash("Added to Wallet (preview)") }
                Text("Preview. The real pass is signed by Arenza.")
                    .font(.system(size: 9)).foregroundColor(Color(arenza: "#4a5568"))
            }
        case 3:
            VStack(spacing: 8) {
                caption("Step 3 · Show at the counter")
                passCard(big: true)
                Text("Staff scan the code. The server returns your member label and the offer.")
                    .font(.system(size: 10)).foregroundColor(Color(arenza: "#8892b0"))
                    .multilineTextAlignment(.center)
                action("Staff scans the code", "#00c9b1") { step = 4 }
            }
        case 4:
            card {
                caption("Staff screen")
                Text(memberLabel).font(.system(size: 13, weight: .heavy)).foregroundColor(.white)
                Text(offerText).font(.system(size: 11)).foregroundColor(.white)
                Text("Check the label matches the pass, then enter the subtotal before tax and tip. Also type the receipt number and answer first time here, yes or no (shown on the web demo).")
                    .font(.system(size: 10)).foregroundColor(Color(arenza: "#8892b0"))
                ForEach([("$15 to $30", 15), ("$30 to $50", 30), ("$50 and up", 50)], id: \.0) { r in
                    action("Confirm purchase: \(r.0)", "#00c9b1") {
                        points += r.1; used = true; step = 5; flash("+\(r.1) points")
                    }
                }
                Text("Range buttons credit the low end. Staff can reverse an entry within 24 hours.")
                    .font(.system(size: 9)).foregroundColor(Color(arenza: "#4a5568"))
            }
        default:
            VStack(spacing: 8) {
                caption("Step 5 · Purchase confirmed, pass refreshed")
                passCard(big: false)
                action("Replay the flow", "#1a1e2a") {
                    step = 0; points = 10; used = false; passId = Self.randomId(10)
                }
            }
        }
    }

    // MARK: Pieces
    private func passCard(big: Bool) -> some View {
        VStack(spacing: 0) {
            HStack {
                Text("Arenza Local Pass").font(.system(size: 13, weight: .black)).foregroundColor(.white)
                Spacer()
                Text(memberLabel).font(.system(size: 10, weight: .bold)).foregroundColor(.white.opacity(0.85))
            }
            .padding(.horizontal, 14).padding(.vertical, 10)
            .background(LinearGradient(colors: [Color(arenza: "#ff6b35"), Color(arenza: "#8b5cf6")], startPoint: .leading, endPoint: .trailing))
            VStack(alignment: .leading, spacing: 4) {
                Text("CURRENT OFFER").font(.system(size: 9)).foregroundColor(Color(arenza: "#8892b0"))
                Text(offerText).font(.system(size: 13, weight: .heavy))
                    .foregroundColor(used ? Color(arenza: "#4a5568") : .white)
                    .strikethrough(used)
                Text(offerBiz + (used ? " · Used" : "")).font(.system(size: 10)).foregroundColor(Color(arenza: "#8892b0"))
                ProgressView(value: Double(min(points, 300)), total: 300)
                    .tint(Color(arenza: "#00c9b1")).padding(.top, 4)
                Text("\(points) points · Bronze 50 (a free side or drink) · Silver 150 (10% off for 30 days) · Gold 300 (free entree)")
                    .font(.system(size: 9)).foregroundColor(Color(arenza: "#8892b0"))
                HStack {
                    Spacer()
                    if let img = Self.qrImage(token) {
                        Image(uiImage: img).interpolation(.none).resizable()
                            .frame(width: big ? 170 : 110, height: big ? 170 : 110)
                            .padding(6).background(Color.white).clipShape(RoundedRectangle(cornerRadius: 8))
                    }
                    Spacer()
                }.padding(.top, 6)
                Text(token).font(.system(size: 8, design: .monospaced))
                    .foregroundColor(Color(arenza: "#4a5568")).frame(maxWidth: .infinity)
            }
            .padding(14)
        }
        .background(Color(arenza: "#161a2e"))
        .clipShape(RoundedRectangle(cornerRadius: 16))
        .overlay(RoundedRectangle(cornerRadius: 16).stroke(Color.white.opacity(0.08), lineWidth: 1))
    }

    private func card<C: View>(@ViewBuilder _ c: () -> C) -> some View {
        VStack(alignment: .leading, spacing: 8) { c() }
            .padding(12).frame(maxWidth: .infinity, alignment: .leading)
            .background(Color(arenza: "#141720"))
            .clipShape(RoundedRectangle(cornerRadius: 12))
            .overlay(RoundedRectangle(cornerRadius: 12).stroke(Color.white.opacity(0.08), lineWidth: 1))
    }

    private func caption(_ s: String) -> some View {
        Text(s.uppercased()).font(.system(size: 9)).foregroundColor(Color(arenza: "#8892b0"))
            .frame(maxWidth: .infinity, alignment: .leading)
    }

    private func action(_ title: String, _ hex: String, _ run: @escaping () -> Void) -> some View {
        Button(action: run) {
            Text(title).font(.system(size: 12, weight: .heavy)).foregroundColor(.white)
                .frame(maxWidth: .infinity).padding(.vertical, 10)
                .background(Color(arenza: hex)).clipShape(RoundedRectangle(cornerRadius: 10))
                .overlay(RoundedRectangle(cornerRadius: 10).stroke(Color.white.opacity(hex == "#000000" ? 0.3 : 0), lineWidth: 1))
        }.buttonStyle(.plain)
    }

    private func flash(_ m: String) {
        toast = m
        DispatchQueue.main.asyncAfter(deadline: .now() + 2.2) { toast = nil }
    }

    private static func randomId(_ n: Int) -> String {
        let chars = Array("ABCDEFGHJKLMNPQRSTUVWXYZ23456789")
        return String((0..<n).map { _ in chars.randomElement()! })
    }

    private static func qrImage(_ s: String) -> UIImage? {
        let f = CIFilter.qrCodeGenerator()
        f.message = Data(s.utf8)
        guard let out = f.outputImage?.transformed(by: CGAffineTransform(scaleX: 8, y: 8)) else { return nil }
        let ctx = CIContext()
        guard let cg = ctx.createCGImage(out, from: out.extent) else { return nil }
        return UIImage(cgImage: cg)
    }
}
