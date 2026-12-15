# Orion Campus Map

A campus map that students keep up to date to help each other find places and facilities. These terms are proposals until the team agrees them.

## Language

**Update**:
Campus information a student sends for other students, such as a state, a room detail or a new facility. Help between students takes this form only, never messages.
_Avoid_: Report, post, comment

**Quick update**:
An update that wears off with time: a facility state, a busy-now update or a tag. It needs no sign-in.

**Lasting change**:
An update that stays until someone changes it: a new facility, a correction to one (such as its name, total or place), a removal, or new room details. Anyone can send one; the team checks it.

**Busy-now update**:
A quick update saying how busy an open study space is at that moment.
_Avoid_: Crowd prediction, occupancy estimate

**Confirmation** (later, Sprint 2):
A student's "Still the same", agreeing that an update is true.
_Avoid_: Vote, like

**Thanks**:
A student's "Say thanks", showing that an update helped them. It carries no words and says nothing about whether the update is true.
_Avoid_: Like, review

**Seen count**:
How many times an update was shown to students on an opened card. Each browser adds to it at most once per update. It is not a count of people.
_Avoid_: Views, reach

**Uncertain** (later, Sprint 2):
How a facility or room shows while a report of Not working or Absent has not yet been matched by enough other people. Reports of Working or Present are shown at once and are never Uncertain.

**Unknown**:
How a facility or room shows when there is no current information. It never means not working.

**Facility**:
A usable thing in a building that students can update, such as a toilet, lift, drinking fountain or microwave. It is either an Official facility or an Added facility.
_Avoid_: Amenity, POI

**Official facility**:
A facility listed on the University's official map. Its name, type and position come only from the map; students update its state but cannot change what it is.

**Added facility**:
A facility that a student or the team adds to the map, such as a microwave, printer or vending machine. A type outside the fixed list is added as Other with a short label. Other is handled like any fixed type.

**Facility group**:
One record of several alike Added facilities in one place, such as eight microwaves in a kitchen. It has a quantity, and is moved, reported and removed as one. Editing its recorded total keeps its history but makes the current usage unconfirmed until a new report. Its report is the latest observation, not a stock count: it does not track which one is which.
_Avoid_: Inventory, stock

**Faulty count**:
How many in a facility group the latest report found not working. The rest are not known to work. Unknown when nobody counted; never added up across reports.

**Partial availability**:
A group with some units confirmed working. It records the working and faulty counts separately; any remaining units are unchecked. Finding faults alone never implies that the rest work.

**Removal**:
Taking a whole record off the map because it should not be there, such as one added by mistake. A student asks for it, and the record stays until the team approves. It is not a report: a facility missing today is reported Absent, and one broken is reported Not working.
_Avoid_: Delete (in the app's words)

**Room**:
A space on a floor, as listed on the University's official map. Split shapes with the same room code are one room.

**Condition**:
Whether a facility can be used right now: Unknown, Working or Not working.

**Presence**:
Whether a facility is there at all: Unknown, Present or Absent. Floor progress counts a facility type as known when its presence is Present or Absent.

**Unconfirmed change**:
A lasting change that the team has not checked yet. An added facility shows meanwhile, marked Unconfirmed. For a correction or a removal, everyone keeps seeing the old information.
_Avoid_: Uncertain (that is about a facility's state)

**Check**:
The team's decision on an unconfirmed change: approve it, so everyone sees it, or reject it. Rejecting deletes the name and details the student typed.
_Avoid_: Review, moderate

**Team**:
The project members. Until sign-in exists, the team is recognised by a shared passphrase checked on the server, which unlocks checking changes and undo.

**Volunteer** (later, Sprint 2):
A signed-in student whom the team has approved to add facilities and check changes.

**Flag**:
A student's "This looks wrong", asking the team to check something. It removes nothing.

**Facility type**:
The kind of an Added facility: microwave, printer, vending machine, water or other. Toilets and study spaces are not facility types, because the University's map data already has them: toilets as rooms now and as Official facilities later (ADR 0002), and study spaces as rooms.

**Room kind**:
What a room is used for, taken from the University's map data, such as a study space, a toilet or a teaching room. Nobody adds rooms. The filter offers study spaces and toilets as room kinds, apart from facility types.

**Open study space**:
A designated study place that students can use. Prayer rooms, community spaces and disability resource rooms are never one.

**Tag**:
A fixed label a student chooses to describe a place, such as quiet. It has no free text.
_Avoid_: Review, comment

**Favourite place**:
A place a student saves for quick return. Only that student sees it.

**Marker**:
An easily seen facility or object on a floor that helps a student work out where they are on the map.

**Badge**:
A virtual award given to a signed-in student for contributing updates.

**Mascot**:
The made-up kiwi character that greets, thanks and encourages students in lines written by the team. It is not a person or an AI chat.
_Avoid_: Assistant, chatbot
