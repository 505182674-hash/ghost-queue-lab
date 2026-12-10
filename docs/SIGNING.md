# Code signing policy

## Current status

The initial Windows build is unsigned. This project does not currently claim approval, sponsorship or a certificate from SignPath Foundation. The project intends to apply for its open source program. If accepted, releases will identify the provider and certificate holder and will clearly distinguish signed files from unsigned development builds.

## Responsibilities

[505182674-hash](https://github.com/505182674-hash), the repository owner, is the project maintainer, committer, reviewer and prospective release approver. External contributors may propose changes through pull requests. The maintainer reviews changes, including changes to build scripts and workflows, before merging. Additional signers require a public policy update. Accounts with repository write access or signing access must use multi-factor authentication.

## Release procedure

1. Review the source, version metadata, tests and workflow for the intended release commit.
2. Build the Windows executable from that commit on GitHub Actions. Inspect test results and record the workflow run. Do not substitute a locally uploaded executable for the build artifact.
3. Until a signing service approves the project, mark releases as unsigned. If signing becomes available, restrict signing to this project's own binary, verify the product name 幽灵堵车 and version, and require manual approval for each request.
4. Verify the resulting Authenticode signature, publisher and timestamp before describing a release as signed. Publish the checksum of the exact distributed file and a link to this policy with the release. A checksum alone does not authenticate the publisher.

## Privacy

The app runs locally. It does not collect personal data, contact network services, send telemetry, install background components or change system security settings. Speech is generated in memory using an installed Windows voice. The app can be removed by deleting its executable.
