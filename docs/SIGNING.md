# Code signing and privacy policy

GhostQueue Lab is maintained by [505182674-hash](https://github.com/505182674-hash), the project owner, committer, reviewer and release approver. Contributors submit pull requests. The maintainer reviews the source, dependencies and build instructions before approving a release. All accounts with write or signing access must use multi-factor authentication. Changes to those roles must be reflected here.

## Release status

The historical v1.0.0 release and normal CI builds are unsigned. A signing application or an invitation alone does not authenticate a file. Check each release and the actual Windows Authenticode signature. For releases issued under the Foundation program, the attribution is “Free code signing provided by [SignPath.io](https://signpath.io/), certificate by [SignPath Foundation](https://signpath.org/).” This attribution applies only to files actually signed under that program.

## Procedure

1. Review the intended commit on main, including workflow changes, version metadata and tests. Use a GitHub-hosted Windows runner to build from the repository. The public build uses local speech when available and includes no pre-recorded system voices.
2. Only the project executable GhostQueue.exe is submitted. The WebView2 SDK binaries embedded in it are distributed unchanged under Microsoft's terms. The build checks the SDK archive against a fixed SHA-256. Confirm the project's artifact configuration and dependency eligibility with the signing provider.
3. Signing is opt-in on a manual workflow run from main. Restrict the signing service account to submission for this project. A human approver must inspect the source revision, trusted build origin, artifact and policy in SignPath and approve each release separately. Never sign a locally substituted executable.
4. Verify the returned publisher, Authenticode chain, timestamp and product version. Test the signed file on Windows. Publish only the verified artifact with its SHA-256, build link, provider attribution and this policy. Signing and publication are separate operations.

## Privacy

The application renders the lesson locally and does not collect analytics, transmit personal information or load remote lesson assets. It uses WebView2 local storage for preferences, progress, tutorials and scores. The host caches two SDK components and WebView2 user data in the user's local application data folder under GhostQueueLab/Story. The browser version stores progress in the browser profile. Local speech depends on installed voices. The OS, browser and WebView2 runtime may independently use network services according to their own settings. No account is required to play. See [Windows notes](../src/WINDOWS.md) for cache removal.
