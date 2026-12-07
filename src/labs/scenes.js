// The enterprise network map: bands, modules and their animated scenes. Data only (no JSX),
// so tests/scenes.test.mjs can load it. Coordinates are in a 640 x 340 viewBox.
//
// node:  [id, x, y, label, sub?, kind?]   kind: 'infra' (solid) | 'cloud' | undefined
// link:  [a, b, 'dash'?]
// step:  { k: heading, t: caption, flow?: [[id, id, ...]], p?: packet label, hot?: [ids],
//          good?: [ids], bad?: [ids], cut?: [[a, b]], tag?: { id: text }, evil?: true }

const C = 'Networking Concepts';
const I = 'Network Implementations';
const O = 'Network Operations';
const S = 'Network Security';
const T = 'Network Troubleshooting';

export const BANDS = [
  { id: 'wan', label: 'Cloud & WAN', modules: ['internet', 'cloud', 'remote'] },
  { id: 'edge', label: 'Edge', modules: ['edge', 'security'] },
  { id: 'core', label: 'Core', modules: ['routing', 'availability'] },
  { id: 'dist', label: 'Distribution', modules: ['vlan'] },
  { id: 'access', label: 'Access', modules: ['switching', 'wireless'] },
  { id: 'services', label: 'Services', modules: ['services', 'management'] },
  { id: 'dc', label: 'Data center', modules: ['datacenter'] },
  { id: 'phys', label: 'Physical', modules: ['physical'] },
  { id: 'all', label: 'Every layer', modules: ['models', 'addressing', 'transport', 'troubleshooting'] },
];

export const MODULES = {
  journey: {
    title: 'One request, every layer',
    see: 'A laptop loads a website, from Wi-Fi to the internet and back',
    domain: C,
    about: 'The whole enterprise network in one pass. Each step is a layer you can open from the map.',
    facts: [['Access', 'Gets devices onto the network'], ['Distribution', 'Aggregates access, applies policy, routes between VLANs'], ['Core', 'Moves traffic fast between blocks'], ['Edge', 'Security and the way out']],
    scenes: [
      {
        id: 'web', label: 'Load a web page',
        nodes: [['pc', 50, 280, 'Laptop'], ['ap', 170, 280, 'Wireless AP'], ['acc', 320, 280, 'Access switch', null, 'infra'], ['dist', 320, 190, 'Distribution', 'L3 switch', 'infra'], ['core', 320, 100, 'Core', null, 'infra'], ['srv', 480, 280, 'DHCP + DNS', 'server farm'], ['fw', 440, 100, 'Firewall', 'NAT', 'infra'], ['isp', 550, 100, 'ISP'], ['web', 570, 30, 'Web server', null, 'cloud']],
        links: [['pc', 'ap', 'dash'], ['ap', 'acc'], ['acc', 'dist'], ['dist', 'core'], ['dist', 'srv'], ['core', 'fw'], ['fw', 'isp'], ['isp', 'web']],
        steps: [
          { k: 'Join Wi-Fi', t: 'The laptop associates with the access point and authenticates. The AP bridges it into a VLAN on the access switch.', flow: [['pc', 'ap', 'acc']], p: 'associate', hot: ['ap'] },
          { k: 'Get an address (DHCP)', t: 'It broadcasts a Discover. The distribution switch relays it to the DHCP server, which answers with a lease: IP, mask, gateway and DNS server.', flow: [['pc', 'ap', 'acc', 'dist', 'srv', 'dist', 'acc', 'ap', 'pc']], p: 'DHCP', tag: { pc: '10.1.20.57' } },
          { k: 'Find the gateway (ARP)', t: 'The DNS server is on another subnet, so the laptop first uses ARP to learn its default gateway\'s MAC address.', flow: [['pc', 'ap', 'acc', 'dist', 'acc', 'ap', 'pc']], p: 'ARP', hot: ['dist'] },
          { k: 'Look up the name (DNS)', t: 'The browser needs an IP for the site. The query goes through the gateway to the DNS server, which replies with the address.', flow: [['pc', 'ap', 'acc', 'dist', 'srv', 'dist', 'acc', 'ap', 'pc']], p: 'DNS', hot: ['srv'] },
          { k: 'Route across the core', t: 'The first packet to the web server is a TCP SYN. Distribution routes it to the core, which forwards it toward the edge.', flow: [['pc', 'ap', 'acc', 'dist', 'core', 'fw']], p: 'TCP SYN', hot: ['core'] },
          { k: 'Filter and translate', t: 'The firewall checks its rules, records the session, and PAT swaps the private source address for a public one.', flow: [['fw', 'isp']], p: 'NAT', hot: ['fw'], tag: { fw: '10.1.20.57 → 203.0.113.5' } },
          { k: 'Cross the internet', t: 'The ISP routes the packet between autonomous systems until it reaches the web server.', flow: [['isp', 'web']], p: 'TCP 443' },
          { k: 'The reply comes home', t: 'The server answers. The TCP handshake finishes, TLS sets up encryption, and only then is the page requested and returned. The firewall lets replies back in because it recorded the session.', flow: [['web', 'isp', 'fw', 'core', 'dist', 'acc', 'ap', 'pc']], p: 'HTTPS', good: ['pc'] },
        ],
      },
    ],
  },

  internet: {
    title: 'WAN & internet',
    see: 'Sites joined over the internet, MPLS and SD-WAN',
    domain: C,
    about: 'How an enterprise reaches the outside world and connects its sites.',
    facts: [['BGP', 'Routes between autonomous systems (TCP 179)'], ['MPLS', 'Provider network that forwards on labels'], ['SD-WAN', 'Application-aware, transport agnostic, central policy'], ['PAT', 'Many private hosts share one public IP by port'], ['Multihomed', 'Links to two or more ISPs for redundancy']],
    scenes: [
      {
        id: 'sdwan', label: 'SD-WAN',
        nodes: [['br', 70, 170, 'Branch', 'SD-WAN edge', 'infra'], ['inet', 320, 70, 'Broadband', 'internet', 'cloud'], ['mpls', 320, 270, 'MPLS', 'provider', 'cloud'], ['hq', 560, 170, 'HQ', 'SD-WAN edge', 'infra'], ['ctl', 320, 170, 'Controller', 'policy']],
        links: [['br', 'inet'], ['br', 'mpls'], ['inet', 'hq'], ['mpls', 'hq'], ['br', 'ctl', 'dash'], ['hq', 'ctl', 'dash']],
        steps: [
          { k: 'Central policy', t: 'A controller pushes policy to every edge device. New branches can be provisioned with zero touch: plug in and it downloads its configuration.', flow: [['ctl', 'br'], ['ctl', 'hq']], p: 'policy', hot: ['ctl'] },
          { k: 'Voice takes the best path', t: 'Policy is application aware. Delay-sensitive voice uses the MPLS circuit.', flow: [['br', 'mpls', 'hq']], p: 'voice' },
          { k: 'Backups take the cheap path', t: 'Bulk traffic goes over broadband. SD-WAN is transport agnostic: any link will do.', flow: [['br', 'inet', 'hq']], p: 'backup' },
          { k: 'A circuit fails', t: 'MPLS goes down. The edge notices and moves voice to broadband without anyone changing a route by hand.', flow: [['br', 'inet', 'hq']], p: 'voice', cut: [['br', 'mpls'], ['mpls', 'hq']], bad: ['mpls'] },
        ],
      },
      {
        id: 'bgp', label: 'BGP & failover',
        nodes: [['ent', 90, 170, 'Your network', 'AS 64500', 'infra'], ['a', 300, 70, 'ISP A', 'AS 64501', 'cloud'], ['b', 300, 270, 'ISP B', 'AS 64502', 'cloud'], ['dst', 540, 170, 'Destination', 'AS 64510', 'cloud']],
        links: [['ent', 'a'], ['ent', 'b'], ['a', 'dst'], ['b', 'dst']],
        steps: [
          { k: 'Multihomed', t: 'The enterprise peers with two providers using BGP. Each network is an autonomous system with its own number.', hot: ['ent', 'a', 'b'] },
          { k: 'Pick a path', t: 'BGP chooses a path using policy and attributes such as AS path length. Traffic goes through ISP A.', flow: [['ent', 'a', 'dst']], p: 'packet' },
          { k: 'ISP A fails', t: 'The BGP session drops and its routes are withdrawn.', cut: [['ent', 'a']], bad: ['a'] },
          { k: 'Traffic shifts', t: 'The remaining route through ISP B is now best. Traffic recovers.', flow: [['ent', 'b', 'dst']], p: 'packet', cut: [['ent', 'a']], bad: ['a'], good: ['b'] },
        ],
      },
    ],
  },

  cloud: {
    title: 'Cloud networking',
    see: 'A VPC with public and private subnets, tied to the data center',
    domain: C,
    about: 'Cloud networks use the same ideas, subnets, routes and filters, defined in software.',
    facts: [['VPC', 'Your private, isolated network in a cloud'], ['Internet gateway', 'In and out for public subnets'], ['NAT gateway', 'Outbound only for private subnets'], ['Security group', 'Stateful filter on an instance'], ['Network ACL', 'Stateless filter on a subnet'], ['Direct connection', 'Private circuit, not over the internet'], ['IaaS / PaaS / SaaS', 'You manage less at each step']],
    scenes: [
      {
        id: 'vpc', label: 'Inside a VPC',
        nodes: [['user', 60, 60, 'Internet'], ['igw', 200, 60, 'Internet gateway', null, 'infra'], ['web', 200, 180, 'Web server', 'public subnet'], ['app', 400, 180, 'App + database', 'private subnet'], ['nat', 300, 240, 'NAT gateway', 'public subnet', 'infra'], ['onp', 570, 290, 'Data center'], ['vgw', 420, 290, 'VPN gateway', null, 'infra']],
        links: [['user', 'igw'], ['igw', 'web'], ['web', 'app'], ['app', 'nat'], ['nat', 'igw', 'dash'], ['app', 'vgw'], ['vgw', 'onp']],
        zones: [[120, 130, 390, 195, 'VPC 10.20.0.0/16']],
        steps: [
          { k: 'A visitor arrives', t: 'The internet gateway lets traffic reach the web server in the public subnet. A security group allows only TCP 443.', flow: [['user', 'igw', 'web']], p: 'HTTPS', hot: ['web'] },
          { k: 'Web talks to app', t: 'The app and database sit in a private subnet with no inbound path from the internet.', flow: [['web', 'app']], p: 'query', hot: ['app'] },
          { k: 'Private hosts patch', t: 'They still need updates. A NAT gateway lets them start outbound connections, but nothing outside can start one to them.', flow: [['app', 'nat', 'igw', 'user']], p: 'update', hot: ['nat'] },
          { k: 'Hybrid link', t: 'The data center connects through a VPN over the internet, or a dedicated private circuit for steadier performance.', flow: [['onp', 'vgw', 'app']], p: 'IPsec', hot: ['vgw'] },
        ],
      },
    ],
  },

  remote: {
    title: 'VPN & remote access',
    see: 'Encrypted tunnels for sites and for people',
    domain: S,
    about: 'A VPN builds a private, encrypted path across a network you do not trust.',
    facts: [['Site-to-site', 'Gateways encrypt for whole networks'], ['Client-to-site', 'One user device to the network'], ['Clientless', 'Browser over TLS, nothing installed'], ['IPsec', 'IKE (UDP 500) sets keys; ESP encrypts; AH only authenticates'], ['GRE', 'Tunnels but does not encrypt'], ['Split tunnel', 'Only company traffic uses the VPN']],
    scenes: [
      {
        id: 's2s', label: 'Site-to-site IPsec',
        nodes: [['a', 56, 170, 'Branch PC'], ['ga', 196, 170, 'Branch firewall', null, 'infra'], ['net', 320, 170, 'Internet', null, 'cloud'], ['gb', 456, 170, 'HQ firewall', null, 'infra'], ['b', 590, 170, 'File server']],
        links: [['a', 'ga'], ['ga', 'net'], ['net', 'gb'], ['gb', 'b']],
        steps: [
          { k: 'Interesting traffic', t: 'A branch PC sends to an HQ address. The branch firewall sees it matches the VPN policy.', flow: [['a', 'ga']], p: 'plain' },
          { k: 'IKE negotiates', t: 'The two gateways authenticate each other and agree on keys and algorithms.', flow: [['ga', 'net', 'gb', 'net', 'ga']], p: 'IKE', hot: ['ga', 'gb'] },
          { k: 'Encrypt and wrap', t: 'In tunnel mode, ESP encrypts the whole original packet and adds a new IP header with the gateways as source and destination.', flow: [['ga', 'net', 'gb']], p: 'ESP', tag: { net: 'sees only gateway IPs' } },
          { k: 'Unwrap at HQ', t: 'The HQ firewall decrypts and forwards the original packet. Neither end host knew a VPN was involved.', flow: [['gb', 'b']], p: 'plain', good: ['b'] },
        ],
      },
      {
        id: 'client', label: 'Split vs full tunnel',
        nodes: [['u', 70, 170, 'Remote laptop'], ['vpn', 330, 80, 'VPN concentrator', null, 'infra'], ['corp', 560, 80, 'Company apps'], ['web', 330, 280, 'Public websites', null, 'cloud']],
        links: [['u', 'vpn'], ['vpn', 'corp'], ['u', 'web'], ['vpn', 'web', 'dash']],
        steps: [
          { k: 'Connect', t: 'The client authenticates, ideally with multifactor, and builds an encrypted tunnel.', flow: [['u', 'vpn']], p: 'tunnel', hot: ['vpn'] },
          { k: 'Company traffic', t: 'Requests for internal apps go through the tunnel.', flow: [['u', 'vpn', 'corp']], p: 'internal' },
          { k: 'Split tunnel', t: 'Web browsing goes straight out. Less load on the VPN, but the company cannot inspect it.', flow: [['u', 'web']], p: 'web' },
          { k: 'Full tunnel', t: 'Everything goes through the VPN first. The company can filter it all, at the cost of bandwidth and delay.', flow: [['u', 'vpn', 'web']], p: 'web' },
        ],
      },
    ],
  },

  edge: {
    title: 'Firewall, DMZ & NAT',
    see: 'What gets in, what gets out, and what gets translated',
    domain: S,
    about: 'The edge is where trusted and untrusted networks meet.',
    facts: [['Stateful firewall', 'Allows replies to sessions it saw start'], ['Implicit deny', 'Anything not permitted is dropped'], ['Screened subnet', 'DMZ for public-facing servers'], ['IDS vs IPS', 'IDS alerts on a copy; IPS sits inline and blocks'], ['Static NAT', 'One private to one public'], ['PAT', 'Many to one, told apart by port']],
    scenes: [
      {
        id: 'dmz', label: 'Inbound to the DMZ',
        nodes: [['net', 60, 170, 'Internet', null, 'cloud'], ['fw', 220, 170, 'Firewall', null, 'infra'], ['dmz', 400, 60, 'Web server', 'screened subnet'], ['ips', 400, 230, 'IPS', 'inline', 'infra'], ['lan', 560, 230, 'Internal LAN']],
        links: [['net', 'fw'], ['fw', 'dmz'], ['fw', 'ips'], ['ips', 'lan']],
        steps: [
          { k: 'Public request', t: 'A visitor connects to the public web server. The rule permits TCP 443 into the screened subnet.', flow: [['net', 'fw', 'dmz']], p: 'HTTPS', good: ['dmz'] },
          { k: 'Probe at the inside', t: 'Someone tries RDP to an internal host. No rule permits it, so implicit deny drops it.', flow: [['net', 'fw']], p: 'RDP', evil: true, bad: ['fw'] },
          { k: 'Compromised web server', t: 'If the web server is taken over, the DMZ has no free path inward. The firewall still blocks it.', flow: [['dmz', 'fw']], p: 'attack', evil: true, bad: ['dmz'] },
          { k: 'Inline inspection', t: 'A LAN user visits a bad site. The firewall allows the reply because the session started inside, but the IPS spots the attack and drops it.', flow: [['net', 'fw', 'ips']], p: 'exploit', evil: true, hot: ['ips'] },
        ],
      },
      {
        id: 'pat', label: 'PAT outbound',
        nodes: [['a', 70, 90, '10.0.0.11', 'host A'], ['b', 70, 250, '10.0.0.12', 'host B'], ['fw', 300, 170, 'PAT', '203.0.113.5', 'infra'], ['web', 540, 170, 'Web server', '198.51.100.7', 'cloud']],
        links: [['a', 'fw'], ['b', 'fw'], ['fw', 'web']],
        steps: [
          { k: 'Two hosts, one address', t: 'Both private hosts open connections to the same server. Private addresses cannot be routed on the internet.', flow: [['a', 'fw'], ['b', 'fw']], p: ':50000' },
          { k: 'Translate', t: 'PAT rewrites the source to the public address and gives each flow a unique port, recording both in its table.', flow: [['fw', 'web']], p: 'public', tag: { fw: ':40001 = A, :40002 = B' } },
          { k: 'Replies find their way', t: 'Replies arrive at one public IP. The destination port tells the router which inside host gets each one.', flow: [['web', 'fw', 'a']], p: 'reply', good: ['a'] },
        ],
      },
    ],
  },

  security: {
    title: 'Attacks & defenses',
    see: 'Watch common LAN attacks work, then get stopped',
    domain: S,
    about: 'Most Layer 2 attacks exploit trust. Each has a switch feature that removes it.',
    facts: [['ARP spoofing', 'Dynamic ARP Inspection'], ['Rogue DHCP', 'DHCP snooping'], ['MAC flooding', 'Port security'], ['VLAN hopping', 'No auto trunking; unused native VLAN'], ['Evil twin', '802.1X with certificate validation']],
    scenes: [
      {
        id: 'arp', label: 'ARP spoofing',
        nodes: [['v', 80, 90, 'Victim', '.20'], ['atk', 80, 260, 'Attacker', '.66'], ['sw', 330, 170, 'Switch', null, 'infra'], ['gw', 560, 170, 'Gateway', '.1', 'infra']],
        links: [['v', 'sw'], ['atk', 'sw'], ['sw', 'gw']],
        steps: [
          { k: 'Normal', t: 'The victim sends internet traffic to the gateway MAC it learned with ARP.', flow: [['v', 'sw', 'gw']], p: 'data' },
          { k: 'Lie', t: 'The attacker sends unsolicited ARP replies: the gateway IP is at my MAC. ARP has no authentication, so the victim believes it.', flow: [['atk', 'sw', 'v']], p: 'fake ARP', evil: true, bad: ['atk'] },
          { k: 'On-path', t: 'Traffic now flows through the attacker, who reads it and passes it on so nothing looks broken.', flow: [['v', 'sw', 'atk', 'sw', 'gw']], p: 'data', evil: true, tag: { v: '.1 → attacker MAC' } },
          { k: 'Defense', t: 'Dynamic ARP Inspection checks ARP messages on untrusted ports against the DHCP snooping table and drops the forged ones.', flow: [['atk', 'sw']], p: 'dropped', evil: true, good: ['sw', 'v'] },
        ],
      },
      {
        id: 'dhcp', label: 'Rogue DHCP',
        nodes: [['pc', 80, 170, 'New client'], ['sw', 300, 170, 'Switch', null, 'infra'], ['real', 540, 90, 'DHCP server', 'trusted port'], ['rogue', 540, 260, 'Rogue server', 'user port']],
        links: [['pc', 'sw'], ['sw', 'real'], ['sw', 'rogue']],
        steps: [
          { k: 'Discover', t: 'The client broadcasts for an address. Every server on the segment hears it.', flow: [['pc', 'sw', 'real'], ['pc', 'sw', 'rogue']], p: 'Discover' },
          { k: 'Rogue wins', t: 'The rogue answers first and hands out itself as gateway and DNS server.', flow: [['rogue', 'sw', 'pc']], p: 'Offer', evil: true, bad: ['rogue'] },
          { k: 'Defense', t: 'DHCP snooping drops server messages arriving on untrusted ports. Only the uplink to the real server is trusted.', flow: [['real', 'sw', 'pc'], ['rogue', 'sw']], p: 'Offer', good: ['real', 'pc'] },
        ],
      },
      {
        id: 'mac', label: 'MAC flooding',
        nodes: [['a', 80, 90, 'Host A'], ['atk', 80, 260, 'Attacker'], ['sw', 320, 170, 'Switch', null, 'infra'], ['b', 560, 90, 'Host B']],
        links: [['a', 'sw'], ['atk', 'sw'], ['sw', 'b']],
        steps: [
          { k: 'Normal', t: 'The switch sends frames only to the port where the destination MAC was learned.', flow: [['a', 'sw', 'b']], p: 'private' },
          { k: 'Fill the table', t: 'The attacker sends thousands of frames with random source MACs until the MAC table is full.', flow: [['atk', 'sw']], p: 'fake MACs', evil: true, bad: ['atk'], tag: { sw: 'table full' } },
          { k: 'Floods everywhere', t: 'Once real entries age out and cannot be relearned, frames to those hosts are flooded, so the attacker sees traffic meant for others.', flow: [['a', 'sw', 'b'], ['a', 'sw', 'atk']], p: 'private', evil: true },
          { k: 'Defense', t: 'Port security limits how many MAC addresses a port may use and shuts the port down on violation.', cut: [['atk', 'sw']], good: ['sw'] },
        ],
      },
    ],
  },

  routing: {
    title: 'Routing',
    see: 'How a router picks a path, and what happens when it breaks',
    domain: I,
    about: 'Routers connect networks. Each hop makes its own choice from its routing table.',
    facts: [['Choice order', 'Longest prefix, then administrative distance, then metric'], ['Admin distance', 'Connected 0, static 1, eBGP 20, EIGRP 90, OSPF 110, RIP 120 (Cisco)'], ['OSPF', 'Link state, cost based, areas'], ['EIGRP', 'Advanced distance vector'], ['BGP', 'Path vector, between organizations'], ['Default route', '0.0.0.0/0 catches the rest']],
    scenes: [
      {
        id: 'ospf', label: 'OSPF failover',
        nodes: [['pc', 50, 170, 'PC'], ['r1', 170, 170, 'R1', null, 'infra'], ['r2', 330, 70, 'R2', null, 'infra'], ['r3', 330, 270, 'R3', null, 'infra'], ['r4', 490, 170, 'R4', null, 'infra'], ['srv', 600, 170, 'Server']],
        links: [['pc', 'r1'], ['r1', 'r2'], ['r2', 'r4'], ['r1', 'r3'], ['r3', 'r4'], ['r4', 'srv']],
        steps: [
          { k: 'Neighbors and map', t: 'OSPF routers exchange hellos, become neighbors and flood link state so each holds the same map.', flow: [['r1', 'r2', 'r4'], ['r1', 'r3', 'r4']], p: 'LSA' },
          { k: 'Lowest cost wins', t: 'Each router runs Dijkstra over the map. Cost reflects bandwidth, so the faster top path wins.', flow: [['pc', 'r1', 'r2', 'r4', 'srv']], p: 'packet', tag: { r2: 'cost 20', r3: 'cost 50' } },
          { k: 'Link fails', t: 'R2 to R4 goes down. The change is flooded and routers recalculate.', cut: [['r2', 'r4']], flow: [['r2', 'r1']], p: 'LSA' },
          { k: 'Converged', t: 'Traffic now takes the bottom path. No one typed a route.', cut: [['r2', 'r4']], flow: [['pc', 'r1', 'r3', 'r4', 'srv']], p: 'packet', good: ['r3'] },
        ],
      },
      {
        id: 'lpm', label: 'Longest prefix match',
        nodes: [['r', 160, 170, 'Router', null, 'infra'], ['d', 480, 60, '0.0.0.0/0', 'ISP', 'cloud'], ['s', 480, 170, '10.1.0.0/16', 'via R2'], ['h', 480, 280, '10.1.5.0/24', 'via R3']],
        links: [['r', 'd'], ['r', 's'], ['r', 'h']],
        steps: [
          { k: 'Three routes', t: 'The table holds a default route, a /16 and a more specific /24.', hot: ['d', 's', 'h'] },
          { k: 'To 10.1.5.9', t: 'All three match. The longest prefix, /24, wins no matter which protocol learned it.', flow: [['r', 'h']], p: '10.1.5.9', good: ['h'] },
          { k: 'To 10.1.9.9', t: 'The /24 does not match. The /16 is now the most specific.', flow: [['r', 's']], p: '10.1.9.9', good: ['s'] },
          { k: 'To 8.8.8.8', t: 'Nothing specific matches, so the default route carries it.', flow: [['r', 'd']], p: '8.8.8.8', good: ['d'] },
        ],
      },
    ],
  },

  availability: {
    title: 'High availability',
    see: 'A virtual gateway, bundled links and disaster recovery',
    domain: O,
    about: 'Redundancy removes single points of failure.',
    facts: [['VRRP', 'Open standard first-hop redundancy'], ['HSRP', 'Cisco first-hop redundancy'], ['LACP', 'Bundles links; one flow uses one link'], ['Active-passive', 'Standby waits to take over'], ['RPO', 'Most data loss you can accept'], ['RTO', 'Longest outage you can accept'], ['Sites', 'Hot (ready), warm (partly), cold (space and power)']],
    scenes: [
      {
        id: 'fhrp', label: 'Gateway failover',
        nodes: [['pc', 70, 170, 'PC', 'gateway .1'], ['sw', 220, 170, 'Switch', null, 'infra'], ['a', 400, 80, 'Router A', 'active', 'infra'], ['b', 400, 270, 'Router B', 'standby', 'infra'], ['up', 570, 170, 'Upstream', null, 'cloud']],
        links: [['pc', 'sw'], ['sw', 'a'], ['sw', 'b'], ['a', 'up'], ['b', 'up']],
        steps: [
          { k: 'Virtual gateway', t: 'The two routers share a virtual IP and MAC. Hosts use the virtual IP as their default gateway.', hot: ['a', 'b'], tag: { a: 'shared VIP 10.0.0.1' } },
          { k: 'Active forwards', t: 'Router A answers for the virtual address. B listens for its heartbeats.', flow: [['pc', 'sw', 'a', 'up']], p: 'packet' },
          { k: 'A dies', t: 'Heartbeats stop.', bad: ['a'], cut: [['sw', 'a'], ['a', 'up']] },
          { k: 'B takes over', t: 'B assumes the virtual IP and MAC. The PC changes nothing.', bad: ['a'], cut: [['sw', 'a'], ['a', 'up']], flow: [['pc', 'sw', 'b', 'up']], p: 'packet', good: ['b'] },
        ],
      },
      {
        id: 'lacp', label: 'Link aggregation',
        nodes: [['a', 60, 90, 'PC 1'], ['b', 60, 250, 'PC 2'], ['s1', 220, 170, 'Switch A', null, 'infra'], ['m1', 320, 90, 'Link 1'], ['m2', 320, 250, 'Link 2'], ['s2', 420, 170, 'Switch B', null, 'infra'], ['srv', 580, 170, 'Servers']],
        links: [['a', 's1'], ['b', 's1'], ['s1', 'm1'], ['m1', 's2'], ['s1', 'm2'], ['m2', 's2'], ['s2', 'srv']],
        steps: [
          { k: 'One logical link', t: 'LACP bundles two physical links into one. Spanning Tree sees a single link, so neither is blocked.', hot: ['s1', 's2'] },
          { k: 'Flows are spread', t: 'A hash of addresses or ports picks a member for each flow. One flow never uses both, so its top speed is one link.', flow: [['a', 's1', 'm1', 's2', 'srv'], ['b', 's1', 'm2', 's2', 'srv']], p: 'flow 1' },
          { k: 'A member fails', t: 'Its flows move to the surviving link. The bundle stays up with half the bandwidth.', bad: ['m1'], cut: [['s1', 'm1'], ['m1', 's2']], flow: [['a', 's1', 'm2', 's2', 'srv'], ['b', 's1', 'm2', 's2', 'srv']], p: 'both flows' },
        ],
      },
      {
        id: 'dr', label: 'Disaster recovery',
        nodes: [['u', 70, 170, 'Users'], ['p', 300, 80, 'Primary site', null, 'infra'], ['d', 300, 270, 'Recovery site', null, 'infra'], ['bk', 540, 170, 'Backups', 'off-site']],
        links: [['u', 'p'], ['u', 'd', 'dash'], ['p', 'd'], ['p', 'bk']],
        steps: [
          { k: 'Replicate', t: 'Data is copied to the recovery site on a schedule. Copies must run often enough to meet your RPO.', flow: [['p', 'd']], p: 'replica' },
          { k: 'Disaster', t: 'The primary site is lost.', bad: ['p'], cut: [['u', 'p'], ['p', 'd'], ['p', 'bk']] },
          { k: 'Fail over', t: 'Users are redirected. A hot site is ready in minutes; a cold site can take days. The site you choose must be fast enough to meet your RTO.', bad: ['p'], cut: [['u', 'p'], ['p', 'd'], ['p', 'bk']], flow: [['u', 'd']], p: 'users', good: ['d'] },
        ],
      },
    ],
  },

  vlan: {
    title: 'VLANs, trunks & STP',
    see: 'Segment one switch fabric and keep it loop free',
    domain: I,
    about: 'The distribution layer joins access switches, separates traffic into VLANs and routes between them.',
    facts: [['802.1Q', 'Tags frames on a trunk'], ['Native VLAN', 'Crosses the trunk untagged'], ['SVI', 'Virtual interface that routes a VLAN'], ['Voice VLAN', 'Separates phones from PCs on one port'], ['STP root', 'Lowest bridge ID (priority, then MAC)'], ['RSTP', '802.1w, converges much faster']],
    scenes: [
      {
        id: 'trunk', label: 'Trunk & inter-VLAN',
        nodes: [['a', 70, 280, 'PC A', 'VLAN 10'], ['b', 200, 280, 'PC B', 'VLAN 20'], ['s1', 135, 170, 'Access 1', null, 'infra'], ['d', 330, 70, 'Distribution', 'L3 switch', 'infra'], ['s2', 500, 170, 'Access 2', null, 'infra'], ['c', 500, 280, 'PC C', 'VLAN 10']],
        links: [['a', 's1'], ['b', 's1'], ['s1', 'd'], ['d', 's2'], ['s2', 'c']],
        steps: [
          { k: 'Access ports', t: 'Each PC port belongs to one VLAN. The PC sends ordinary untagged frames.', flow: [['a', 's1']], p: 'untagged', hot: ['a', 'c'] },
          { k: 'Tag on the trunk', t: 'Leaving over the trunk, the switch inserts an 802.1Q tag so the far side knows the VLAN.', flow: [['s1', 'd', 's2']], p: 'tag 10' },
          { k: 'Same VLAN stays Layer 2', t: 'The tag is removed and PC C receives a normal frame. VLAN 20 never saw it.', flow: [['s2', 'c']], p: 'untagged', good: ['c'] },
          { k: 'Different VLAN needs routing', t: 'A to B are different subnets. A sends to its gateway, the distribution SVI, which routes into VLAN 20.', flow: [['a', 's1', 'd', 's1', 'b']], p: 'routed', hot: ['d'] },
        ],
      },
      {
        id: 'stp', label: 'Spanning Tree',
        nodes: [['r', 320, 60, 'Switch 1', 'priority 4096', 'infra'], ['x', 140, 240, 'Switch 2', null, 'infra'], ['y', 500, 240, 'Switch 3', null, 'infra']],
        links: [['r', 'x'], ['r', 'y'], ['x', 'y']],
        steps: [
          { k: 'A loop', t: 'Redundant links form a ring. Ethernet frames have no TTL, so a broadcast would circle forever.', flow: [['x', 'r', 'y', 'x']], p: 'broadcast', evil: true },
          { k: 'Elect the root', t: 'Switches exchange BPDUs. The lowest bridge ID becomes the root.', flow: [['r', 'x'], ['r', 'y']], p: 'BPDU', hot: ['r'] },
          { k: 'Block one port', t: 'Each switch keeps its best path to the root. The remaining redundant link is blocked.', cut: [['x', 'y']], good: ['r'] },
          { k: 'A link fails', t: 'The path to Switch 2 drops. The blocked link is opened and connectivity returns.', cut: [['r', 'x']], flow: [['r', 'y', 'x']], p: 'data', good: ['x'] },
        ],
      },
    ],
  },

  switching: {
    title: 'Switching & port access',
    see: 'MAC learning, ARP and 802.1X at the wall port',
    domain: I,
    about: 'The access layer is where devices plug in, so it is where they are identified.',
    facts: [['Learns', 'From the source MAC of each frame'], ['Floods', 'Broadcasts and unknown destinations'], ['ARP', 'IP address to MAC on the local segment'], ['802.1X', 'Supplicant, authenticator, authentication server'], ['RADIUS', 'UDP 1812 authentication'], ['PoE', '802.3af, at, bt power phones and APs']],
    scenes: [
      {
        id: 'learn', label: 'MAC learning',
        nodes: [['a', 90, 80, 'Host A', 'port 1'], ['sw', 320, 170, 'Switch', null, 'infra'], ['b', 550, 80, 'Host B', 'port 2'], ['c', 550, 270, 'Host C', 'port 3']],
        links: [['a', 'sw'], ['sw', 'b'], ['sw', 'c']],
        steps: [
          { k: 'Empty table', t: 'A wants B but does not know its MAC, so it broadcasts an ARP request. The switch notes A is on port 1.', flow: [['a', 'sw']], p: 'ARP?', tag: { sw: 'A = port 1' } },
          { k: 'Flood', t: 'A broadcast goes out every other port in the VLAN.', flow: [['sw', 'b'], ['sw', 'c']], p: 'ARP?', tag: { sw: 'A = port 1' } },
          { k: 'Reply', t: 'Only B answers. The switch learns B from the source address and sends the reply straight to port 1.', flow: [['b', 'sw', 'a']], p: 'ARP reply', tag: { sw: 'A = 1, B = 2' } },
          { k: 'Unicast', t: 'Now frames go only between the two ports. C sees nothing.', flow: [['a', 'sw', 'b']], p: 'data', good: ['b'], tag: { sw: 'A = 1, B = 2' } },
        ],
      },
      {
        id: 'dot1x', label: '802.1X',
        nodes: [['pc', 80, 170, 'Supplicant', 'laptop'], ['sw', 320, 170, 'Authenticator', 'switch', 'infra'], ['rad', 560, 170, 'Auth server', 'RADIUS']],
        links: [['pc', 'sw'], ['sw', 'rad']],
        steps: [
          { k: 'Port closed', t: 'A device plugs in. The switch passes only EAP over LAN from that port until it is authenticated.', hot: ['sw'] },
          { k: 'Identity', t: 'The switch asks who it is, and the laptop answers with its identity.', flow: [['sw', 'pc', 'sw']], p: 'EAPOL' },
          { k: 'Challenge and prove', t: 'The switch relays it to the RADIUS server. The server challenges, and the laptop proves itself with a password or certificate through the switch.', flow: [['sw', 'rad', 'sw', 'pc', 'sw', 'rad']], p: 'RADIUS' },
          { k: 'Accept', t: 'The server accepts, and can assign a VLAN. The port opens.', flow: [['rad', 'sw', 'pc']], p: 'accept', good: ['pc', 'sw'] },
        ],
      },
    ],
  },

  wireless: {
    title: 'Wireless',
    see: 'Join a network, roam between APs, manage them centrally',
    domain: I,
    about: 'Wi-Fi is the access layer without the cable.',
    facts: [['SSID', 'Network name'], ['BSSID', 'MAC of one AP radio'], ['ESSID', 'One name across many APs'], ['2.4 GHz', 'Channels 1, 6, 11 do not overlap'], ['WPA3', 'SAE replaces pre-shared key authentication'], ['Lightweight AP', 'Managed by a wireless LAN controller']],
    scenes: [
      {
        id: 'join', label: 'Join and roam',
        nodes: [['c', 110, 280, 'Phone'], ['a1', 170, 130, 'AP 1', 'channel 1'], ['a2', 470, 130, 'AP 2', 'channel 6'], ['wlc', 320, 40, 'WLC', null, 'infra'], ['lan', 560, 40, 'LAN']],
        links: [['c', 'a1', 'dash'], ['c', 'a2', 'dash'], ['a1', 'wlc'], ['a2', 'wlc'], ['wlc', 'lan']],
        steps: [
          { k: 'Discover', t: 'APs send beacons naming the SSID. The phone listens or probes and picks the strongest signal.', flow: [['a1', 'c'], ['a2', 'c']], p: 'beacon' },
          { k: 'Authenticate and associate', t: 'The phone authenticates and associates, then a four-way handshake creates fresh encryption keys.', flow: [['c', 'a1']], p: 'associate', hot: ['a1'] },
          { k: 'Controller tunnel', t: 'The lightweight AP tunnels management and often client traffic to the controller.', flow: [['c', 'a1', 'wlc', 'lan']], p: 'data' },
          { k: 'Roam', t: 'Walking toward AP 2, its signal becomes stronger. The phone reassociates; same SSID, new BSSID.', flow: [['c', 'a2', 'wlc', 'lan']], p: 'data', good: ['a2'] },
        ],
      },
    ],
  },

  services: {
    title: 'DHCP & DNS',
    see: 'Addresses and names, across subnets',
    domain: O,
    about: 'Services nearly every device needs before it can do anything else.',
    facts: [['DORA', 'Discover, Offer, Request, Acknowledge'], ['Ports', 'DHCP 67/68, DNS 53'], ['Relay', 'ip helper-address forwards broadcasts'], ['A / AAAA', 'Name to IPv4 / IPv6'], ['PTR', 'Address to name'], ['SLAAC', 'IPv6 self-addressing from router advertisements']],
    scenes: [
      {
        id: 'relay', label: 'DHCP relay',
        nodes: [['pc', 80, 170, 'Client', 'VLAN 20'], ['l3', 320, 170, 'Router', 'relay', 'infra'], ['srv', 560, 170, 'DHCP server', 'VLAN 99']],
        links: [['pc', 'l3'], ['l3', 'srv']],
        steps: [
          { k: 'Broadcast stops', t: 'The Discover is a broadcast, and routers do not forward broadcasts.', flow: [['pc', 'l3']], p: 'Discover' },
          { k: 'Relay', t: 'With a helper address, the router forwards it as unicast to the server, noting which subnet it came from.', flow: [['l3', 'srv']], p: 'unicast', tag: { l3: 'from 10.0.20.1' } },
          { k: 'Pick the scope', t: 'The server uses that subnet address to choose the right scope and sends an Offer back.', flow: [['srv', 'l3', 'pc']], p: 'Offer' },
          { k: 'Request and acknowledge', t: 'The client requests the address and the server confirms the lease.', flow: [['pc', 'l3', 'srv', 'l3', 'pc']], p: 'lease', good: ['pc'] },
        ],
      },
    ],
  },

  management: {
    title: 'Monitoring & management',
    see: 'SNMP, syslog, flow data and time sync',
    domain: O,
    about: 'You cannot fix what you cannot see.',
    facts: [['SNMP', 'Poll UDP 161, trap UDP 162; use v3'], ['Syslog', 'UDP 514, severity 0 (emergency) to 7 (debug)'], ['NTP', 'UDP 123; lower stratum is closer to the source'], ['Flow data', 'Who talked to whom, how much'], ['Port mirroring', 'Copies traffic to an analyzer'], ['Out-of-band', 'Management path separate from production']],
    scenes: [
      {
        id: 'mon', label: 'Telemetry',
        nodes: [['nms', 90, 90, 'NMS', 'SNMP manager'], ['log', 90, 260, 'Log server'], ['sw', 340, 170, 'Switch', 'agent', 'infra'], ['ntp', 560, 90, 'NTP server'], ['an', 560, 260, 'Analyzer']],
        links: [['nms', 'sw'], ['log', 'sw'], ['sw', 'ntp'], ['sw', 'an']],
        steps: [
          { k: 'Same clock', t: 'Devices sync time with NTP so events from different boxes line up.', flow: [['ntp', 'sw']], p: 'NTP' },
          { k: 'Polling', t: 'The manager asks for counters on a schedule. The agent answers from its MIB.', flow: [['nms', 'sw', 'nms']], p: 'GET' },
          { k: 'Trap', t: 'An interface goes down. The switch does not wait to be asked.', flow: [['sw', 'nms']], p: 'trap', evil: true, hot: ['sw'] },
          { k: 'Logs', t: 'The event is also written to a central syslog server with a severity level.', flow: [['sw', 'log']], p: 'syslog' },
          { k: 'Packet capture', t: 'Port mirroring copies traffic to an analyzer without disturbing the original flow.', flow: [['sw', 'an']], p: 'copy' },
        ],
      },
    ],
  },

  datacenter: {
    title: 'Data center fabric',
    see: 'Spine and leaf, VXLAN and storage traffic',
    domain: C,
    about: 'Data centers are built for server-to-server traffic.',
    facts: [['Spine-leaf', 'Every leaf connects to every spine'], ['East-west', 'Between servers; north-south goes in or out'], ['VXLAN', 'Layer 2 over Layer 3, 24-bit ID, UDP 4789'], ['SAN', 'Block storage: Fibre Channel or iSCSI (TCP 3260)'], ['NAS', 'File storage: NFS or SMB'], ['Three-tier', 'Core, distribution, access']],
    scenes: [
      {
        id: 'vx', label: 'Spine-leaf + VXLAN',
        nodes: [['s1', 220, 50, 'Spine 1', null, 'infra'], ['s2', 420, 50, 'Spine 2', null, 'infra'], ['l1', 120, 170, 'Leaf 1', 'VTEP', 'infra'], ['l2', 320, 170, 'Leaf 2', null, 'infra'], ['l3', 520, 170, 'Leaf 3', 'VTEP', 'infra'], ['a', 120, 290, 'VM A'], ['st', 320, 290, 'Storage'], ['b', 520, 290, 'VM B']],
        links: [['s1', 'l1'], ['s1', 'l2'], ['s1', 'l3'], ['s2', 'l1'], ['s2', 'l2'], ['s2', 'l3'], ['l1', 'a'], ['l2', 'st'], ['l3', 'b']],
        steps: [
          { k: 'Equal paths', t: 'Any server reaches any other on another leaf in leaf, spine, leaf. Both spines carry traffic.', flow: [['a', 'l1', 's1', 'l3', 'b'], ['a', 'l1', 's2', 'l3', 'b']], p: 'east-west' },
          { k: 'Encapsulate', t: 'VM A and B share a Layer 2 segment. Leaf 1 wraps the frame in UDP with the segment ID.', flow: [['a', 'l1']], p: 'frame', hot: ['l1'] },
          { k: 'Route the wrapper', t: 'The fabric routes it as an ordinary IP packet.', flow: [['l1', 's2', 'l3']], p: 'VXLAN' },
          { k: 'Unwrap', t: 'Leaf 3 removes the wrapper and delivers the original frame.', flow: [['l3', 'b']], p: 'frame', good: ['b'] },
          { k: 'Spine fails', t: 'Lose a spine and every pair still has a path, with less total bandwidth.', bad: ['s1'], cut: [['s1', 'l1'], ['s1', 'l2'], ['s1', 'l3']], flow: [['a', 'l1', 's2', 'l2', 'st']], p: 'storage' },
        ],
      },
    ],
  },

  physical: {
    title: 'Cabling, closets & power',
    see: 'From the wall jack to the main closet',
    domain: I,
    about: 'Everything above rides on cable, rack space and electricity.',
    facts: [['MDF', 'Main distribution frame, where service enters'], ['IDF', 'Floor or area closet'], ['Copper run', '100 m maximum channel'], ['Backbone', 'Usually fiber between closets'], ['PoE budget', 'Total watts the switch can supply'], ['UPS', 'Bridges until the generator takes over'], ['Hot/cold aisle', 'Equipment draws cold air from the front']],
    scenes: [
      {
        id: 'run', label: 'The cable run',
        nodes: [['pc', 50, 100, 'Phone'], ['jack', 150, 100, 'Wall jack'], ['pp', 270, 100, 'Patch panel', 'IDF'], ['sw', 390, 100, 'PoE switch', 'IDF', 'infra'], ['mdf', 560, 100, 'Core + router', 'MDF', 'infra'], ['ups', 390, 260, 'UPS'], ['dem', 560, 260, 'Demarc', 'ISP handoff']],
        links: [['pc', 'jack'], ['jack', 'pp'], ['pp', 'sw'], ['sw', 'mdf'], ['ups', 'sw'], ['mdf', 'dem']],
        steps: [
          { k: 'Horizontal cabling', t: 'A copper cable runs from the wall jack to a patch panel. The whole channel, patch cords included, stays within 100 m.', flow: [['pc', 'jack', 'pp', 'sw']], p: 'Cat6' },
          { k: 'Power over the same cable', t: 'The switch powers the phone with PoE.', flow: [['sw', 'pp', 'jack', 'pc']], p: '48 V', hot: ['sw', 'pc'] },
          { k: 'Backbone fiber', t: 'The closet connects to the main room with fiber: more bandwidth, longer distance, immune to electrical noise.', flow: [['sw', 'mdf']], p: 'light' },
          { k: 'Out to the provider', t: 'The demarcation point is where your responsibility ends and the provider begins.', flow: [['mdf', 'dem']], p: 'WAN' },
          { k: 'Power cut', t: 'The UPS keeps the switch, and so the phone, alive until a generator starts or you shut down cleanly.', flow: [['ups', 'sw', 'pp', 'jack', 'pc']], p: 'battery', hot: ['ups'] },
        ],
      },
    ],
  },

  models: {
    title: 'OSI & encapsulation',
    see: 'Which addresses change at each hop and which do not',
    domain: C,
    about: 'Each layer adds a header on the way down and removes it on the way up.',
    facts: [['PDUs', 'Segment (4), packet (3), frame (2), bits (1)'], ['MAC addresses', 'Rewritten at every router hop'], ['IP addresses', 'Stay end to end (unless NAT)'], ['TTL', 'Drops by one per router; zero is discarded'], ['Switch', 'Layer 2'], ['Router', 'Layer 3']],
    scenes: [
      {
        id: 'hop', label: 'Hop by hop',
        nodes: [['a', 60, 170, 'Host A', 'MAC aa'], ['r1', 240, 170, 'Router 1', 'bb | cc', 'infra'], ['r2', 420, 170, 'Router 2', 'dd | ee', 'infra'], ['b', 580, 170, 'Host B', 'MAC ff']],
        links: [['a', 'r1'], ['r1', 'r2'], ['r2', 'b']],
        steps: [
          { k: 'First frame', t: 'The packet is addressed to B by IP, but the frame is addressed to the next hop: router 1.', flow: [['a', 'r1']], p: 'aa → bb', tag: { a: 'IP A → B, TTL 64' } },
          { k: 'Strip and rebuild', t: 'Router 1 removes the frame, reads the IP header, lowers TTL and builds a new frame.', flow: [['r1', 'r2']], p: 'cc → dd', tag: { r1: 'IP A → B, TTL 63' } },
          { k: 'Last hop', t: 'Router 2 does the same, now addressing the frame to host B.', flow: [['r2', 'b']], p: 'ee → ff', tag: { r2: 'IP A → B, TTL 62' } },
          { k: 'Delivered', t: 'The MAC addresses changed at every hop. The IP addresses never did.', good: ['a', 'b'] },
        ],
      },
    ],
  },

  addressing: {
    title: 'IP addressing & subnetting',
    see: 'How a host decides what is local',
    domain: C,
    about: 'The subnet mask splits an address into network and host parts.',
    facts: [['Private', '10/8, 172.16/12, 192.168/16'], ['APIPA', '169.254/16: no DHCP answer'], ['Usable hosts', '2 to the host bits, minus 2'], ['VLSM', 'Different mask sizes in one network'], ['IPv6 link-local', 'fe80::/10'], ['IPv6 global', '2000::/3']],
    scenes: [
      {
        id: 'local', label: 'Local or remote?',
        nodes: [['a', 80, 170, '192.168.1.10', '/26 host'], ['sw', 250, 170, 'Switch', null, 'infra'], ['b', 420, 70, '192.168.1.40', 'same subnet'], ['gw', 420, 270, '192.168.1.1', 'gateway', 'infra'], ['c', 570, 270, '192.168.1.100', 'other subnet']],
        links: [['a', 'sw'], ['sw', 'b'], ['sw', 'gw'], ['gw', 'c']],
        steps: [
          { k: 'Apply the mask', t: 'A /26 splits the last octet into blocks of 64. Host .10 lives in the .0 to .63 block.', hot: ['a'] },
          { k: 'Same block', t: '.40 is inside the block, so A ARPs for it and sends directly.', flow: [['a', 'sw', 'b']], p: 'direct', good: ['b'] },
          { k: 'Different block', t: '.100 is in the .64 to .127 block. A sends to its gateway even though the addresses look alike.', flow: [['a', 'sw', 'gw', 'c']], p: 'routed', hot: ['gw'] },
        ],
      },
    ],
  },

  transport: {
    title: 'Ports, TCP & UDP',
    see: 'How one address serves many applications',
    domain: C,
    about: 'Ports pick the application. TCP adds reliability; UDP does not.',
    facts: [['TCP', 'Connection, sequencing, acknowledgments, retransmit'], ['UDP', 'No connection, low overhead'], ['Well-known ports', '0 to 1023'], ['Socket', 'IP address plus port'], ['ICMP', 'Errors and ping; no ports']],
    scenes: [
      {
        id: 'ports', label: 'Reliable vs fast',
        nodes: [['c', 90, 170, 'Client'], ['web', 520, 80, 'HTTPS', 'TCP 443'], ['voip', 520, 260, 'Voice media', 'UDP']],
        links: [['c', 'web'], ['c', 'voip']],
        steps: [
          { k: 'Handshake', t: 'TCP opens with SYN, SYN-ACK, ACK before any data.', flow: [['c', 'web', 'c', 'web']], p: 'handshake', hot: ['web'] },
          { k: 'Acknowledged data', t: 'Segments are numbered and acknowledged. A lost one is sent again.', flow: [['c', 'web']], p: 'segment', good: ['web'] },
          { k: 'Just send', t: 'Voice media goes over UDP with no handshake. A late retransmission would be useless, so lost audio stays lost.', flow: [['c', 'voip']], p: 'datagram', hot: ['voip'] },
        ],
      },
    ],
  },

  troubleshooting: {
    title: 'Troubleshooting',
    see: 'Isolate a fault by testing one hop at a time',
    domain: T,
    about: 'Work the method, and move outward from the host until something fails.',
    facts: [['1', 'Identify the problem'], ['2', 'Establish a theory'], ['3', 'Test the theory'], ['4', 'Plan of action'], ['5', 'Implement or escalate'], ['6', 'Verify and prevent'], ['7', 'Document']],
    scenes: [
      {
        id: 'isolate', label: 'Find the break',
        nodes: [['pc', 60, 170, 'PC', 'cannot browse'], ['gw', 220, 170, 'Gateway', null, 'infra'], ['edge', 380, 170, 'Edge', null, 'infra'], ['inet', 520, 80, '8.8.8.8', null, 'cloud'], ['dns', 520, 270, 'DNS server']],
        links: [['pc', 'gw'], ['gw', 'edge'], ['edge', 'inet'], ['edge', 'dns']],
        steps: [
          { k: 'Identify', t: 'The user cannot open any website. Gather facts: since when, who else, what changed.', bad: ['pc'] },
          { k: 'Ping the gateway', t: 'The reply comes back, so the cable, VLAN and address are fine.', flow: [['pc', 'gw', 'pc']], p: 'ping', good: ['gw'] },
          { k: 'Ping outside', t: 'A public address answers, so routing and the internet link work.', flow: [['pc', 'gw', 'edge', 'inet']], p: 'ping', good: ['gw', 'inet'] },
          { k: 'Try a name', t: 'The lookup times out. Theory: DNS.', flow: [['pc', 'gw', 'edge', 'dns']], p: 'nslookup', evil: true, bad: ['dns'] },
          { k: 'Test the theory', t: 'Run the same lookup against 8.8.8.8. It answers, so the local DNS server is the fault. Now plan the fix.', flow: [['pc', 'gw', 'edge', 'inet', 'edge', 'gw', 'pc']], p: 'nslookup', good: ['inet'], bad: ['dns'] },
          { k: 'Fix, verify, document', t: 'Restore the DNS service, confirm sites load, and record the cause and fix.', flow: [['pc', 'gw', 'edge', 'dns']], p: 'nslookup', good: ['dns', 'pc'] },
        ],
      },
    ],
  },
};
