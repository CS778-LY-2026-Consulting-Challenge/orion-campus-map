/** Curated summaries of University pages. Geometry and room data remain in the runtime map adapter. */
export type BuildingProfile = { description: string; source: string }
const arts = 'https://www.auckland.ac.nz/en/arts/about-the-faculty/location-maps.html'
const creative = 'https://www.auckland.ac.nz/en/arts/current-students/studios-workshops-equipment/building-hours.html'
const science = 'https://www.auckland.ac.nz/en/science/about-the-faculty/our-faculty/locations-and-maps.html'
const engineering = 'https://www.auckland.ac.nz/assets/engineering/prospectuses-and-guides/engineering-undergraduate-handbook-2025.pdf'
const heritage = 'https://www.auckland.ac.nz/en/on-campus/our-campuses/landmarks-facilities/heritage-cultural-highlights.html'
const library = 'https://www.auckland.ac.nz/en/library/hours.html'
const profile = (description: string, source: string): BuildingProfile => ({ description, source })

export const buildingProfiles: Record<string, BuildingProfile | undefined> = {
  '102': profile('A historic house hosting the Staff Common Room Club, functions, events and lectures. Some facilities are for members and their guests.', 'https://www.auckland.ac.nz/en/about-us/community-services/old-government-house.html'),
  '104': profile('Old Choral Hall provides silent study space, computer workstations, and kitchen facilities with casual seating.', 'https://www.auckland.ac.nz/en/on-campus/our-campuses/study-spaces.html'),
  '105': profile('The historic ClockTower, originally the Old Arts Building, is a distinctive City Campus landmark dating from the 1920s.', heritage),
  '105S': profile('The south wing of the historic ClockTower complex, originally the Old Arts Building.', heritage),
  '106': profile('The George Mason Biology Building forms part of the biological sciences facilities and includes an SBS computer lab.', science),
  '107': profile('Maclaurin Chapel and hall support spiritual wellbeing, prayer, reflection and chaplaincy gatherings for students and staff. This is not a spare study-seat listing.', 'https://www.auckland.ac.nz/en/students/student-support/personal-support/spiritual-religious-support/maclaurin-chaplaincy/about-maclaurin-chaplaincy.html'),
  '109': profile('The General Library provides library services and study spaces. It also houses the City Campus Student Hub and Student IT Hub.', library),
  '110': profile('The Thomas Building complex houses the School of Biological Sciences and the Maurice Wilkins Centre.', science),
  '110N': profile('The Thomas Building extension forms part of the biological sciences complex, including the School of Biological Sciences and Maurice Wilkins Centre.', science),
  '113': profile('Home to Te Puna Wānanga, Ngā Tauira marae, Tūtahi Tonu wharenui and Pasifika Success.', arts),
  '201': profile('Te Pūtahi Tangata brings together social sciences, education, communication and dance studios, student support, and study and social spaces.', arts),
  '206': profile('Te Puna Aronui is the Humanities Building, supporting subjects including history, English, philosophy, art history and languages.', arts),
  '207': profile('Teaching and academic spaces for applied language studies and critical studies in education.', arts),
  '212': profile('A base for faculty facilities and services.', arts),
  '215': profile('Includes the Tuākana Study Space on the ground floor.', arts),
  '250': profile('The Music Building supports music teaching and performance, including the Music Theatre.', creative),
  '260': profile('Home to the Business School, with lecture theatres, computer labs, work rooms, social spaces and cafés.', 'https://www.auckland.ac.nz/en/business/current-students/facilities-resources/facilities-oggb.html'),
  '301': profile('Part of the Science Centre, supporting science teaching and research and the faculty’s schools and departments.', science),
  '302': profile('Science Centre building housing faculty services and chemical sciences, environment, marine science and psychology activities.', science),
  '303': profile('Science Centre building supporting computer science, mathematics, physics and statistics.', science),
  '303S': profile('The south section of the Science Centre complex supporting computer science, mathematics, physics and statistics.', science),
  '310': profile('Hiwa is the University’s recreation centre for sport, exercise and wellbeing.', 'https://www.auckland.ac.nz/en/on-campus/facilities-and-services/sport-and-recreation/recreation.html'),
  '315': profile('A student study and computing hub, with quiet and collaborative study areas, computer and training rooms, a student kitchen, and food and retail services.', 'https://www.auckland.ac.nz/en/on-campus/facilities-and-services/kate-edger-information-commons.html'),
  '401': profile('The Engineering Tower contains lecture theatres, computer labs, student engagement services, and civil and environmental engineering spaces.', engineering),
  '402': profile('An engineering teaching building with flexible learning rooms and the Leech Study Area.', engineering),
  '405': profile('Te Herenga Mātai Pūkaha supports engineering teaching and research, with lecture theatres, computer labs, workshops and multidisciplinary learning spaces.', engineering),
  '421E': profile('The east building of the School of Architecture and Planning.', 'https://www.auckland.ac.nz/en/engineering/current-students/resources/building-access.html'),
  '421W': profile('The west building of the School of Architecture and Planning.', 'https://www.auckland.ac.nz/en/engineering/current-students/resources/building-access.html'),
  '431': profile('An Elam fine arts building with specialist creative facilities, including photography facilities.', creative),
  '432': profile('Part of the Elam fine arts buildings used for fine arts study and creative work.', creative),
  '433': profile('An Elam fine arts building with specialist workshops for woodwork, printmaking, metalwork and ceramics.', creative),
  '802': profile('Home to Te Herenga Ture, the Davis Law Library, providing law library services and study space.', library),
  '804': profile('The Fisher Building includes music teaching spaces.', arts),
  '820': profile('The Kenneth Myers Centre supports music and dance activities.', arts),
}
