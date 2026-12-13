// WalletModels.swift — Arenza (TableSpin Integration)
// Data models for sponsor-branded spin/scratch games and QR membership wallet.

import Foundation
import SwiftUI

// MARK: - Sponsor Business

struct SponsorBusiness: Identifiable {
    let id: String
    let name: String
    let tagline: String
    let emoji: String
    let brandColor: String          // hex
    let brandColorSecondary: String
    let category: BusinessCategory
    let websiteURL: String
    let address: String
    let phoneNumber: String

    var brandSwiftColor: Color { Color(arenza: brandColor) }
    var secondarySwiftColor: Color { Color(arenza: brandColorSecondary) }
}

enum BusinessCategory: String {
    case restaurant = "Restaurant"
    case bar        = "Bar & Lounge"
    case cafe       = "Café"
    case qsr        = "Fast Casual"
    case venue      = "Venue"
}

enum SpinRewardType: String {
    case percentOff     = "percent_off"
    case fixedDiscount  = "fixed"
    case freeItem       = "free_item"
    case bonusPoints    = "bonus_pts"
    case tryAgain       = "try_again"
    case mystery        = "mystery"
}

// MARK: - Spin Reward (won prize)

struct SpinReward: Identifiable {
    let id: UUID
    let rewardCode: String
    let sponsorId: String
    let sponsorName: String
    let sponsorEmoji: String
    let sponsorBrandColor: String
    let sponsorWebsiteURL: String
    let rewardType: SpinRewardType
    let rewardLabel: String
    let rewardValue: String
    var status: RewardStatus
    let createdAt: Date
    let expiresAt: Date
    var claimedAt: Date?

    var isExpired: Bool { expiresAt < Date() && status == .active }
    var isValid: Bool   { status == .active && !isExpired }
    var timeRemaining: TimeInterval { max(0, expiresAt.timeIntervalSinceNow) }

    var qrPayload: String {
        // Simple signed payload (production would be HMAC-SHA256)
        let payload: [String: String] = [
            "v": "1", "type": "reward",
            "rid": id.uuidString, "sid": sponsorId,
            "code": rewardCode, "exp": "\(Int(expiresAt.timeIntervalSince1970))"
        ]
        return (try? JSONSerialization.data(withJSONObject: payload))
            .flatMap { String(data: $0, encoding: .utf8) } ?? rewardCode
    }
}

enum RewardStatus: String {
    case active  = "active"
    case claimed = "claimed"
    case expired = "expired"
}

// MARK: - Member Card

struct MemberCard: Identifiable {
    let id: String                  // same as sponsorId
    let memberId: String
    let sponsorId: String
    let sponsorName: String
    let sponsorEmoji: String
    let sponsorBrandColor: String
    let sponsorWebsiteURL: String
    let tierLabel: String
    let tierEmoji: String
    let tierColor: String
    let totalPoints: Int
    let totalSpend: Double
    let memberSince: Date

    var qrPayload: String {
        let payload: [String: String] = [
            "v": "1", "type": "member",
            "mid": memberId, "sid": sponsorId
        ]
        return (try? JSONSerialization.data(withJSONObject: payload))
            .flatMap { String(data: $0, encoding: .utf8) } ?? memberId
    }
}

// MARK: - Demo Sponsor Businesses

extension SponsorBusiness {
    static let all: [SponsorBusiness] = [sakuraBites, copperGrill, tapRoom, blueAgave]

    // 1. Sakura Bites — Japanese-NYC Fusion
    static let sakuraBites = SponsorBusiness(
        id: "sakura-bites",
        name: "Sakura Bites",
        tagline: "Japanese-NYC Fusion",
        emoji: "🌸",
        brandColor: "#c9924e",
        brandColorSecondary: "#8b1a1a",
        category: .restaurant,
        websiteURL: "https://sakurabites.com",
        address: "342 W 44th St, New York, NY 10036",
        phoneNumber: "(212) 555-0181"
    )

    // 2. The Copper Grill — American Steakhouse
    static let copperGrill = SponsorBusiness(
        id: "copper-grill",
        name: "The Copper Grill",
        tagline: "Prime Cuts. Craft Cocktails.",
        emoji: "🥩",
        brandColor: "#8B4513",
        brandColorSecondary: "#D2691E",
        category: .restaurant,
        websiteURL: "https://coppergrill.com",
        address: "89 Hudson St, New York, NY 10013",
        phoneNumber: "(212) 555-0247"
    )

    // 3. The Tap Room — Sports Bar
    static let tapRoom = SponsorBusiness(
        id: "tap-room",
        name: "The Tap Room",
        tagline: "Watch the Game. Win the Deal.",
        emoji: "🍺",
        brandColor: "#1a472a",
        brandColorSecondary: "#ffd700",
        category: .bar,
        websiteURL: "https://taproom.bar",
        address: "215 Bleecker St, New York, NY 10012",
        phoneNumber: "(212) 555-0319"
    )

    // 4. Blue Agave — Mexican Cantina
    static let blueAgave = SponsorBusiness(
        id: "blue-agave",
        name: "Blue Agave",
        tagline: "Handcrafted Tacos & Mezcal",
        emoji: "🌮",
        brandColor: "#1e5fa8",
        brandColorSecondary: "#f59e0b",
        category: .restaurant,
        websiteURL: "https://blueagave.mx",
        address: "540 LaGuardia Pl, New York, NY 10012",
        phoneNumber: "(212) 555-0402"
    )
}

// MARK: - Demo Member Cards

extension MemberCard {
    static func demo(for business: SponsorBusiness) -> MemberCard {
        MemberCard(
            id: business.id,
            memberId: "MBR-A3F2-9X71",
            sponsorId: business.id,
            sponsorName: business.name,
            sponsorEmoji: business.emoji,
            sponsorBrandColor: business.brandColor,
            sponsorWebsiteURL: business.websiteURL,
            tierLabel: "Regular",
            tierEmoji: "🔥",
            tierColor: business.brandColor,
            totalPoints: 1250,
            totalSpend: 67.50,
            memberSince: Date().addingTimeInterval(-30 * 86400)
        )
    }
}
