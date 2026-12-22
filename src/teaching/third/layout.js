import {registration} from '../../survey.js'
import {teachingSites} from '../sites.js'

export const thirdSite=registration(0,0,...teachingSites[3])
export const axis=2.775, hallWidth=18.45, lakeZ=-36.3, partitionZ=-9.4
export const pitStart=-30, pitEnd=-15, pitHalf=5.35, entryLevel=.72, lowerLevel=-3.12
export const passageStart=-14.9, passageEnd=-11.5
export const courtBeds=[[-2.4,15.6],[4.5,15.6],[-2.4,4],[4.5,4]]

// Cut the two continuous campus surfaces just inside the retaining walls.
export const atriumOpening=[[-1,pitStart],[1,pitStart],[1,pitEnd],[-1,pitEnd]]
  .map(([s,z])=>thirdSite.point(axis+s*pitHalf,z))
