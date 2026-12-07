import { CidrVisual, SubnetCalc, Vlsm } from './Subnetting.jsx';
import { Encapsulation, OsiOrder, OsiSort } from './Osi.jsx';
import { FirewallRules, PortsDrill, PortsReference } from './Ports.jsx';
import { TcpClose, TcpOpen, UdpCompare } from './Handshake.jsx';
import { TopologyIdentify, TopologySandbox } from './Topology.jsx';
import { CableSpecs, Connectors, EthStandards, WireRj45 } from './Cables.jsx';
import { BuildNetwork, DevicesDrill, DevicesReference } from './Devices.jsx';
import { Compare, CompressDrill, Shorthand } from './Ipv6.jsx';
import Routing from './Routing.jsx';
import Vlan from './Vlan.jsx';
import { ChannelPlan, WirelessDrill, WirelessStandards } from './Wireless.jsx';
import { DhcpTerms, DnsLookup, DnsRecords, Dora } from './DhcpDns.jsx';
import { AttackDrill, AttackReference, Incidents, SecurityConcepts } from './Attacks.jsx';
import { Diagnose, Methodology, SymptomsDrill, ToolsDrill } from './Troubleshooting.jsx';

import { MODULES } from './scenes.js';

const a = (id, label, Component) => ({ id, label, Component });

// Hands-on activities per map module (see scenes.js). Most hands-on first.
export const ACTIVITIES = {
  edge: [a('firewall', 'Firewall rules', FirewallRules), a('build', 'Build a network', BuildNetwork), a('devices', 'Device drill', DevicesDrill), a('devref', 'Devices reference', DevicesReference)],
  security: [a('incidents', 'Incidents', Incidents), a('drill', 'Attack drill', AttackDrill), a('concepts', 'Concepts', SecurityConcepts), a('ref', 'Reference', AttackReference)],
  routing: [a('build', 'Route builder', Routing)],
  vlan: [a('segment', 'Segmentation lab', Vlan)],
  wireless: [a('channels', 'Channel planning', ChannelPlan), a('standards', 'Standards', WirelessStandards), a('drill', 'Drill', WirelessDrill)],
  services: [a('dora', 'DHCP DORA', Dora), a('dns', 'DNS lookup', DnsLookup), a('records', 'Record types', DnsRecords), a('terms', 'DHCP terms', DhcpTerms)],
  datacenter: [a('sandbox', 'Failure sandbox', TopologySandbox), a('identify', 'Identify topologies', TopologyIdentify)],
  physical: [a('wire', 'Wire an RJ45', WireRj45), a('connectors', 'Connectors', Connectors), a('specs', 'Cable specs', CableSpecs), a('standards', 'Ethernet standards', EthStandards)],
  models: [a('encap', 'Encapsulation', Encapsulation), a('sort', 'Sort onto layers', OsiSort), a('order', 'Layer order', OsiOrder)],
  addressing: [a('calc', 'Calculate subnets', SubnetCalc), a('vlsm', 'VLSM planner', Vlsm), a('cidr', 'CIDR visualizer', CidrVisual), a('compress', 'Compress IPv6', CompressDrill), a('shorthand', 'IPv6 shorthand', Shorthand), a('compare', 'IPv4 vs IPv6', Compare)],
  transport: [a('open', 'Handshake', TcpOpen), a('close', 'Teardown', TcpClose), a('udp', 'UDP', UdpCompare), a('drill', 'Port drill', PortsDrill), a('ref', 'Port reference', PortsReference)],
  troubleshooting: [a('diagnose', 'Diagnose tickets', Diagnose), a('method', 'Methodology', Methodology), a('tools', 'Tools', ToolsDrill), a('symptoms', 'Symptoms', SymptomsDrill)],
};

export const MODULE_COUNT = Object.keys(MODULES).length - 1; // the tour is not a layer
export const ACTIVITY_COUNT = Object.values(ACTIVITIES).reduce((n, l) => n + l.length, 0);
