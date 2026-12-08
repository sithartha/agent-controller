// swift-tools-version: 5.9
import PackageDescription

let package = Package(
    name: "AgentControllerHelper",
    platforms: [.macOS(.v14)],
    targets: [
        .executableTarget(
            name: "AgentControllerHelper",
            path: "Sources/AgentControllerHelper",
            linkerSettings: [.linkedFramework("ServiceManagement")]
        )
    ]
)
