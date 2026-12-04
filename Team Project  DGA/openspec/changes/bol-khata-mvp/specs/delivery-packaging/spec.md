# Spec Delta

## Purpose

Makes the prototype deliverable exactly as Round 2 grades it: a public repository that starts with one command, runs without secrets, and ships with a demo video and a pitch deck.

## ADDED Requirements

### Requirement: Public repository

The system SHALL be delivered as a public source repository that anyone can open without authentication and that contains the team's own application code.

#### Scenario: Repository is public
- **WHEN** a reviewer opens the repository URL in a logged-out browser
- **THEN** the source files, README and commit history are visible without a login

#### Scenario: Own code, not a starter template
- **WHEN** the application source is inspected
- **THEN** it contains at least 300 lines of the team's own application logic, and a starter template with only small edits is not presented as the build

#### Scenario: Repository stays available
- **WHEN** the submission is reviewed before 2 December
- **THEN** the repository remains public and its default branch still contains the submitted build

### Requirement: One-command start

The system SHALL start from a clean clone with `docker compose up`, with no manual build or dependency installation step.

#### Scenario: Clean clone start
- **WHEN** a reviewer clones the repository and runs `docker compose up` with no other setup
- **THEN** the app image builds or pulls, the container starts, and the app becomes reachable without further commands

#### Scenario: Published port
- **WHEN** the compose file is read
- **THEN** it publishes container port 80 on host port 3000 as `3000:80`

#### Scenario: Main screen, not a default page
- **WHEN** a reviewer opens `http://localhost:3000`
- **THEN** the app's main ledger screen is shown, not an nginx or framework default page

#### Scenario: Container health
- **WHEN** the app container is running
- **THEN** a healthcheck reports it healthy and the compose file stops it cleanly

### Requirement: Keyless boot

The system SHALL start and show its main screen without any secret key, account or environment file.

#### Scenario: No keys present
- **WHEN** the app is started with no environment variables and no `.env` file
- **THEN** the main screen renders and voice, typed entry and the ledger all work

#### Scenario: No key committed
- **WHEN** the repository is searched
- **THEN** it contains no real API key, token or password

#### Scenario: Optional enhancement only
- **WHEN** a feature would need a third-party key
- **THEN** that feature is absent or shows a "key not set" notice, and no core flow depends on it

### Requirement: Environment example

The system SHALL include a `.env.example` that documents every environment variable with placeholder values, and SHALL run without a `.env` file.

#### Scenario: Example file present
- **WHEN** the repository root is listed
- **THEN** `.env.example` exists and every variable it lists has a non-secret placeholder

#### Scenario: Starts without the file
- **WHEN** `.env.example` is not copied to `.env`
- **THEN** `docker compose up` still starts a working app

### Requirement: README runs as written

The system SHALL include a README whose setup, run and demo commands work from a clean clone.

#### Scenario: Setup section
- **WHEN** a reviewer follows the README from the first command
- **THEN** every command succeeds as written and no undocumented step is required

#### Scenario: Documented scope and limits
- **WHEN** the README is read
- **THEN** it states what works, which browsers support voice input, and which features are not built

### Requirement: Demo video

The system SHALL ship with a demo video of at most three minutes that shows the product working, including a live voice interaction.

#### Scenario: Video is reachable
- **WHEN** a reviewer opens the video link logged out
- **THEN** the video plays on YouTube as public or unlisted, and is not a Vimeo or Drive link

#### Scenario: Voice shown live
- **WHEN** the video is watched
- **THEN** it shows a spoken Hinglish sentence creating a ledger entry, a balance question answered, and a payment recorded

#### Scenario: Length limit
- **WHEN** the video duration is checked
- **THEN** it is three minutes or less

### Requirement: Pitch deck

The system SHALL ship with a pitch deck as a PDF of at most 30 pages and 10 MB that covers problem and solution, users and market, dependencies and risks, and the launch plan.

#### Scenario: Deck format
- **WHEN** the deck is opened
- **THEN** it is a PDF no larger than 10 MB and no longer than 30 pages

#### Scenario: Required content
- **WHEN** the deck text is read
- **THEN** it states the problem and the solution, who the users are and how many there could be, which third-party services the product depends on and what happens if they become costly or unavailable, and how the first users will be reached

#### Scenario: Text carries the argument
- **WHEN** the deck is reviewed without its images
- **THEN** each key point is written as text rather than conveyed only by a picture

### Requirement: Optional live link

The system MAY be delivered with a hosted live link, and SHALL NOT depend on that link to be judged.

#### Scenario: Live link provided
- **WHEN** a live link is submitted
- **THEN** it opens the app over HTTPS with no login and stays working until 2 December

#### Scenario: Live link absent
- **WHEN** no live link is submitted
- **THEN** the repository and compose start remain sufficient to run and review the build

### Requirement: Submission stays verifiable

The system SHALL keep every submitted artifact reachable until the review window closes.

#### Scenario: Recheck before deadline
- **WHEN** the submission is rechecked before 2 December
- **THEN** the repository, video and optional live link all still open and the compose start still succeeds
