# Kontaq

Community Quran reflection platform.

## Language

**Tadabbur**:
The practice and program of reflecting on the Quran one page a day ("1 hari 1 halaman"). Members follow it through daily Materials.
_Avoid_: using "Tadabbur" to mean a single day's reading

**Material**:
One daily reading unit within Tadabbur: a reflection text tied to a page of Quran verses (its Related Verses).
_Avoid_: Tadabbur page, lesson

**Group** (Kelompok):
The cohort a member belongs to. Its start date determines when each quiz and evaluation is open; a member without a Group has no schedule and cannot work on either.

**Window** (Jadwal):
The period in which a member may start a quiz or evaluation. It does not cut short an Attempt already under way.
_Avoid_: using it for how long an Attempt lasts

**Attempt**:
One member's single run at a quiz or evaluation, lasting its full duration from the moment it is opened. It ends when the member submits or time runs out.

**Timed out**:
Said of an Attempt that ended without being submitted. It is scored on its saved answers and counts as finished, but a Late Permission can replace it. The member therefore sees the score, but not the correct answers.
_Avoid_: using it for a Window that has closed

**Late Permission** (Izin Telat):
An admin-approved exception that lets one member start one quiz or evaluation after its Window has closed, until a set deadline. It presupposes a schedule, so only a member of a Group can request one, and not for an Attempt that is submitted or still running. Once granted, the member starts over with the full duration, and any Attempt they had opened but not submitted, including one that Timed out, is discarded.
_Avoid_: Izin Terlambat; using it for materials or attendance

**Online**:
Said of any user, member or admin, who did something in Kontaq within the last 5 minutes, whether in the member app or the admin panel. Background refreshes the app makes by itself are not activity.
_Avoid_: using it to mean "logged in" or "has the app open"

## Relationships

- **Tadabbur** is delivered as a sequence of **Materials**
- A **Material** has one or more related Quran verses
- A member belongs to at most one **Group**
- A member has at most one **Attempt** per quiz or evaluation
- A **Late Permission** belongs to one member and covers exactly one quiz or evaluation

## Flagged ambiguities

- The bottom-nav label "Tadabbur" opens Materials, while the `/tadabbur` route is the surah list. Resolved: "Tadabbur" is the program, and **Material** is the daily reading unit.
