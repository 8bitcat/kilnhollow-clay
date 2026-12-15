// swift-tools-version: 5.9
// Lokal Capacitor-plugin för Game Center (Kilnhollow 1.1, kopia av Cafe Tycoon 1.2). Paketnamnet och produkten måste heta
// KilnGamecenter: det är namnet som cap sync räknar fram ur npm-namnet kiln-gamecenter
// (CapApp-SPM/Package.swift) och som ios-linux/mall/Package.swift använder.
import PackageDescription

let package = Package(
    name: "KilnGamecenter",
    platforms: [.iOS(.v15)],
    products: [
        .library(
            name: "KilnGamecenter",
            targets: ["GameCenterPlugin"])
    ],
    dependencies: [
        .package(url: "https://github.com/ionic-team/capacitor-swift-pm.git", from: "8.0.0")
    ],
    targets: [
        .target(
            name: "GameCenterPlugin",
            dependencies: [
                .product(name: "Capacitor", package: "capacitor-swift-pm"),
                .product(name: "Cordova", package: "capacitor-swift-pm")
            ],
            path: "ios/Sources/GameCenterPlugin",
            linkerSettings: [.linkedFramework("GameKit")])
    ]
)
