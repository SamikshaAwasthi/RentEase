import React, { createContext, useContext, useMemo, useState } from 'react';
import { ScrollView, StatusBar, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { bill, buildings, colors as c, ownerDashboard, ownerProfile, power, recentOwnerActivities, tenants, total, units } from './data';
import { PropertyArtwork } from './components/PropertyArtwork';
import { AppFrame } from './components/AppFrame';
import { BrandLockup } from './components/BrandLockup';
import { PersonPortrait } from './components/PersonPortrait';
import { DemoQr } from './components/DemoQr';
import { PaymentSuccessMark } from './components/PaymentSuccessMark';

type Kind = 'welcome'|'role'|'login-roles'|'owner-login'|'tenant-login'|'register'|'forgot'|'owner'|'tenant-home'|'buildings'|'building'|'add-building'|'building-payment'|'upi-payment'|'upi-tenant-payment'|'payment-result'|'tenants'|'add-tenant'|'tenant-payment'|'receipt'|'tenant'|'rent-settings'|'meter'|'generate-bill'|'bill'|'invoices'|'invoice'|'history'|'profile'|'tenant-bills';

type FormState = { values: Record<string, string>; setValues: React.Dispatch<React.SetStateAction<Record<string, string>>> };
const FormContext = createContext<FormState | null>(null);

function Field({ label, placeholder, value }: { label: string; placeholder?: string; value?: string }) {
  const form = useContext(FormContext);
  const lower = label.toLowerCase();
  const icon = lower.includes('email') ? '✉' : lower.includes('phone') ? '⌕' : lower.includes('password') ? '◈' : lower.includes('address') ? '⌖' : lower.includes('reading') ? '▁' : lower.includes('rent') || lower.includes('rate') ? '₹' : '♙';
  return <View style={s.fieldWrap}><View style={s.inputShell}><Text style={s.fieldIcon}>{icon}</Text><TextInput accessibilityLabel={label} placeholder={placeholder || label} placeholderTextColor="#8D899B" value={value ?? form?.values[label] ?? ''} onChangeText={text => form?.setValues(previous => ({ ...previous, [label]: text }))} keyboardType={lower.includes('email') ? 'email-address' : lower.includes('phone') ? 'phone-pad' : lower.includes('rent') || lower.includes('reading') || lower.includes('rate') || lower.includes('units') ? 'numeric' : 'default'} autoCapitalize={lower.includes('email') || lower.includes('password') ? 'none' : 'sentences'} secureTextEntry={lower.includes('password')} style={s.input}/></View></View>;
}

const routes: Record<string,string> = {
  'Owner dashboard':'/owner', 'Buildings':'/buildings', 'My Buildings':'/buildings', 'Tenants':'/tenants', 'Bills':'/generate-bill',
  'Invoices':'/invoices', 'Profile':'/profile', 'My Bills':'/tenant-bills', 'Payment History':'/history', 'My Profile':'/profile',
};

export function RentScreen({ kind }: { kind: Kind }) {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const [tab, setTab] = useState('Active');
  const [values, setValues] = useState<Record<string,string>>({});
  const [notice, setNotice] = useState('');
  const go = (path: string) => router.push(path as never);
  const action = (label: string, path?: string) => path ? go(path) : setNotice('Saved in this demo. No payment or account data was sent.');
  const heading = titleFor(kind);
  const Button = ({ label, path, secondary=false }: {label:string;path?:string;secondary?:boolean}) => <TouchableOpacity onPress={()=>action(label,path)} style={[s.button, secondary && s.buttonSecondary]}><Text style={[s.buttonText,secondary&&s.buttonTextSecondary]}>{label}</Text></TouchableOpacity>;
  const Card = ({ children, style }: {children:React.ReactNode;style?:object}) => <View style={[s.card,style]}>{children}</View>;
  const Label = ({ children }: {children:React.ReactNode}) => <Text style={s.sectionTitle}>{children}</Text>;
  const Line = ({ label, value, strong=false }: {label:string;value:string;strong?:boolean}) => <View style={s.line}><Text style={[s.lineLabel,strong&&s.strong]}>{label}</Text><Text style={[s.lineValue,strong&&s.strong]}>{value}</Text></View>;

  const content = useMemo(() => {
    if (kind === 'welcome') return <View style={s.welcomePage}><View style={s.welcomeHero}><BrandLockup inverse/><Text style={s.welcomeKicker}>Property Rent Management</Text><Text style={s.welcomeSubtitle}>Rent management, made simple.</Text><View style={s.welcomeHeroArt}><PropertyArtwork variant="hero" style={s.welcomeBuilding}/></View></View><View style={s.welcomeFeatures}>{[['⌂','Manage Properties'],['♙','Add & Manage Tenants'],['▤','Generate Bills & Invoices'],['◷','Track Payments & Dues']].map(([icon,label])=><View key={label} style={s.featureRow}><Text style={s.featureIcon}>{icon}</Text><Text style={s.featureText}>{label}</Text></View>)}<Button label="Get Started" path="/role"/><Button label="I Already Have an Account" path="/login-roles" secondary/></View></View>;
    if (kind === 'role') return <><Text style={s.screenTitle}>Choose Your Role</Text><Text style={s.subtitle}>Tell us how you want to use RentEase</Text><Card style={s.roleCard}><View style={s.roleArtwork}><PersonPortrait role="owner" style={s.rolePerson}/><PropertyArtwork variant="hero" style={s.roleBuilding}/></View><Text style={s.cardTitle}>Property Owner</Text><Text style={s.muted}>Manage buildings, tenants and rent.</Text><Button label="Continue as owner" path="/register"/></Card><Card style={s.roleCard}><View style={s.roleArtwork}><PersonPortrait role="tenant" style={s.rolePerson}/><View style={s.keyBadge}><Text style={s.keyBadgeText}>⌑</Text></View></View><Text style={s.cardTitle}>Tenant</Text><Text style={s.muted}>View rent bills and payment history.</Text><Button label="Continue as tenant" path="/tenant-login" secondary/></Card></>;
    if(kind==='login-roles') return <><Text style={s.screenTitle}>Choose Your Role</Text><Text style={s.subtitle}>Select an account to continue</Text><Card style={s.roleCard}><View style={s.roleArtwork}><PersonPortrait role="owner" style={s.rolePerson}/><PropertyArtwork variant="hero" style={s.roleBuilding}/></View><Text style={s.cardTitle}>Property Owner</Text><Text style={s.muted}>Sign in to manage your properties</Text><Button label="Owner Login" path="/owner-login"/></Card><Card style={s.roleCard}><View style={s.roleArtwork}><PersonPortrait role="tenant" style={s.rolePerson}/><View style={s.keyBadge}><Text style={s.keyBadgeText}>⌑</Text></View></View><Text style={s.cardTitle}>Tenant</Text><Text style={s.muted}>Sign in to see your bills and payment history</Text><Button label="Tenant Login" path="/tenant-login" secondary/></Card></>;
    if(kind==='owner-login'||kind==='tenant-login') return <><View style={s.authBrand}><BrandLockup/></View><Text style={s.screenTitle}>{kind==='owner-login'?'Owner Login':'Tenant Login'}</Text><Text style={s.subtitle}>Log in to your RentEase account</Text><Field label="Mobile number or email"/><Field label="Password"/><TouchableOpacity onPress={()=>go('/forgot')}><Text style={s.link}>Forgot Password?</Text></TouchableOpacity><Button label="Login" path={kind==='owner-login'?'/owner':'/tenant-home'}/><Text style={s.helper}>Demo login accepts any details.</Text></>;
    if(kind==='register') return <><View style={s.screenIllustration}><View style={s.buildingGlyph}><Text style={s.buildingGlyphText}>▦</Text></View></View><Text style={s.screenTitle}>Owner Registration</Text><Text style={s.subtitle}>Set up your owner account</Text><Field label="Full name"/><Field label="Email address"/><Field label="Phone number"/><Field label="Password"/><Field label="Confirm password"/><Button label="Create Account" path="/add-building"/><Text style={s.helper}>Your first building can be added after registration.</Text></>;
    if (kind==='forgot') return <><Text style={s.subtitle}>Enter your email or phone and we’ll show a demo confirmation.</Text><Field label="Email or phone"/><Button label="Send reset link"/><Button label="Back to login" path="/owner-login" secondary/></>;
    if (kind==='owner') {
      const totalBuildings = buildings.length;
      const totalUnits = buildings.reduce((sum, building) => sum + building.units, 0);
      const activeTenants = tenants.filter(tenant => tenant.status === 'Active').length;
      const vacatedTenants = tenants.filter(tenant => tenant.status === 'Vacated').length;
      const metrics = [
        ['⌂', totalBuildings, 'Buildings'],
        ['▦', totalUnits, 'Total Units'],
        ['♙', activeTenants, 'Active Tenants'],
        ['▤', vacatedTenants, 'Vacated Tenants'],
      ];
      const quickActions = [
        ['▦', 'Add Building', '/add-building'],
        ['♙', 'Add Tenant', '/add-tenant'],
        ['▤', 'Generate Bill', '/generate-bill'],
        ['▧', 'Invoices', '/invoices'],
      ];
      return <>
        <View style={s.dashboardHeading}>
          <View style={{ flex: 1 }}>
            <Text style={s.title}>Good Morning, {ownerProfile.name.split(' ')[0]}</Text>
            <Text style={s.muted}>{ownerProfile.role}</Text>
            <Text style={s.profileEmail}>{ownerProfile.email}</Text>
          </View>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel="Open owner profile" onPress={() => go('/profile')}>
            <PersonPortrait role="owner" style={s.profilePortrait}/>
          </TouchableOpacity>
        </View>
        <TouchableOpacity onPress={() => go('/buildings')}>
          <Card style={s.propertyBanner}>
            <PropertyArtwork variant="hero" style={s.bannerBuilding}/>
            <View style={s.bannerCopy}><Text style={s.bannerTitle}>My Properties</Text><Text style={s.bannerSub}>{totalBuildings} Buildings</Text></View>
            <Text style={s.bannerArrow}>›</Text>
          </Card>
        </TouchableOpacity>
        <View style={s.grid}>{metrics.map(([icon, value, label]) => <Card key={label} style={s.metric}><Text style={s.metricIcon}>{icon}</Text><Text style={s.metricValue}>{value}</Text><Text style={s.metricLabel}>{label}</Text></Card>)}</View>
        <Card style={s.feature}>
          <Text style={s.featureLabel}>RENT COLLECTED · THIS MONTH</Text>
          <Text style={s.featureAmount}>₹{ownerDashboard.rentCollectedThisMonth.toLocaleString('en-IN')}</Text>
          <Text style={s.featureFoot}>↑ {ownerDashboard.collectionChangePercent}% from last month</Text>
        </Card>
        <Card style={s.pendingCard}><View><Text style={s.cardTitle}>Pending Rent</Text><Text style={s.muted}>Awaiting collection</Text></View><Text style={s.pendingAmount}>₹{ownerDashboard.pendingRent.toLocaleString('en-IN')}</Text></Card>
        <Label>Quick Actions</Label>
        <View style={s.quickActions}>{quickActions.map(([icon, label, path]) => <TouchableOpacity key={label} style={s.quickAction} onPress={() => go(path)}><View style={s.quickActionIcon}><Text style={s.metricIcon}>{icon}</Text></View><Text style={s.quickActionLabel}>{label}</Text></TouchableOpacity>)}</View>
        <View style={s.sectionHeader}><Label>Recent Activities</Label><Text style={s.link} onPress={() => go('/history')}>See all</Text></View>
        {recentOwnerActivities.map((activity, index) => <Card key={activity.id} style={s.activity}><View style={[s.dot, { backgroundColor: index === 0 ? c.green : c.purple }]} /><View style={{ flex: 1 }}><Text style={s.cardTitle}>{activity.title}</Text><Text style={s.muted}>{activity.time}</Text></View></Card>)}
      </>;
    }
    if (kind==='tenant-home') return <><View style={s.dashboardHeading}><View><Text style={s.title}>Hi, Rahul 👋</Text><Text style={s.muted}>Tenant · Green Valley, Room 101</Text></View><PersonPortrait role="tenant" style={s.profilePortrait}/></View><Card style={s.dueCard}><View style={s.sectionRow}><Text style={s.cardTitle}>Total Due · May 2026</Text><Text style={s.invoiceIcon}>▤</Text></View><Text style={s.dueAmount}>₹10,140</Text><Text style={s.muted}>Due on 10 Jun 2026</Text></Card><Label>Bill Summary</Label><Card><Line label="Monthly Rent" value="₹10,000"/><Line label="Electricity (14 units)" value="₹140"/><Line label="Amount Paid" value="₹0"/><Line label="Outstanding" value="₹10,140" strong/></Card><Label>Quick Access</Label><View style={s.quickActions}>{[['▤','My Bills','/tenant-bills'],['◷','Payment History','/history'],['▧','Invoices','/invoices'],['◉','Profile','/profile']].map(([icon,label,path])=><TouchableOpacity key={label} style={s.quickAction} onPress={()=>go(path)}><View style={s.quickActionIcon}><Text style={s.metricIcon}>{icon}</Text></View><Text style={s.quickActionLabel}>{label}</Text></TouchableOpacity>)}</View></>;
    if(kind==='buildings') return <><View style={s.sectionHeader}><View><Text style={s.screenTitle}>My Buildings</Text><Text style={s.muted}>Manage your registered properties</Text></View><TouchableOpacity onPress={() => go('/add-building')} style={s.addCircle}><Text style={s.addCircleText}>＋</Text></TouchableOpacity></View>{buildings.map(building => <TouchableOpacity key={building.id} onPress={() => go('/building/' + building.id)}><Card style={s.buildingCard}><PropertyArtwork style={s.buildingImage}/><Text style={s.cardTitle}>{building.name}</Text><Text style={s.muted}>⌖  {building.address}</Text><Text style={s.buildingMeta}>{building.units} Units  ·  {building.occupied} Occupied</Text><Text style={s.purpleText}>{building.rent} / month</Text></Card></TouchableOpacity>)}</>;
    if(kind==='building') { const building=buildings.find(item => item.id === String(params.id)) || buildings[0]; return <><PropertyArtwork style={s.detailImage}/><Text style={s.screenTitle}>{building.name}</Text><Text style={s.subtitle}>⌖  {building.address}</Text><Card><View style={s.gridSummary}><View><Text style={s.metricValue}>{building.units}</Text><Text style={s.metricLabel}>Total Units</Text></View><View><Text style={s.metricValue}>{building.occupied}</Text><Text style={s.metricLabel}>Occupied</Text></View><View><Text style={s.metricValue}>{building.units - building.occupied}</Text><Text style={s.metricLabel}>Vacant</Text></View></View></Card><View style={s.sectionHeader}><Label>Rooms & Units</Label><Text style={s.link} onPress={() => go('/add-tenant')}>＋ Add Tenant</Text></View>{building.rooms.map(room => <TouchableOpacity key={room.id} onPress={() => go('/tenant/' + room.id)}><Card style={s.roomRow}><View style={s.roomGlyph}><Text style={s.metricIcon}>▦</Text></View><View style={{flex:1}}><Text style={s.cardTitle}>Room {room.id}</Text><Text style={s.muted}>{room.tenant} · ₹{room.rent.toLocaleString('en-IN')} / month</Text></View><Text style={room.status === 'Vacant' ? s.orangeText : room.status === 'Vacated' ? s.muted : s.greenText}>{room.status}  ›</Text></Card></TouchableOpacity>)}</>; }
    if(kind==='add-building') return <><View style={s.screenIllustration}><PropertyArtwork variant="hero" style={s.paymentBuilding}/></View><Text style={s.screenTitle}>Add Building</Text><Text style={s.subtitle}>Add your property details</Text><Field label="Building name"/><Field label="Address"/><Field label="Total rooms / units"/><Field label="Expected monthly rent (per unit)"/><Button label="Continue" path="/building-payment"/></>;
    if(kind==='building-payment') return <><View style={s.screenIllustration}><PropertyArtwork variant="hero" style={s.paymentBuilding}/></View><Text style={s.screenTitle}>Activate Your Building</Text><Text style={s.subtitle}>One-time building registration charge</Text><Text style={s.price}>₹1,000</Text><Text style={s.muted}>Per building · charged once</Text><View style={s.checkList}>{['List and manage your building','Add rooms and units','Register and manage tenants','Generate rent and electricity bills'].map(item=><Text key={item} style={s.checkRow}>✓  {item}</Text>)}</View><Button label="Pay ₹1,000" path="/upi-payment"/></>;
    if(kind==='upi-payment') return <><Text style={s.screenTitle}>Pay via UPI</Text><Text style={s.subtitle}>Demo payment for building registration</Text><View style={s.upiLogo}><Text style={s.upiWord}>UPI</Text></View><DemoQr/><Card><Line label="UPI ID" value="rentease@upi"/><Line label="Amount" value="₹1,000"/><Line label="For" value="Building Registration"/></Card><Button label="I've Paid (Demo)" path="/payment-result"/><Button label="Cancel" path="/building-payment" secondary/></>;
    if(kind==='upi-tenant-payment') return <><Text style={s.screenTitle}>Pay to RentEase</Text><Text style={s.subtitle}>Demo payment for tenant registration</Text><View style={s.upiLogo}><Text style={s.upiWord}>UPI</Text></View><DemoQr/><Card><Line label="UPI ID" value="rentease@upi"/><Line label="Amount" value="₹200"/><Line label="For" value="Tenant Registration"/></Card><Button label="I've Paid (Demo)" path="/receipt"/><Button label="Cancel" path="/tenant-payment" secondary/></>;
    if(kind==='receipt') return <><View style={s.successPanel}><PaymentSuccessMark/><Text style={s.screenTitle}>Registration Successful</Text><Text style={s.subtitle}>Demo receipt · no real payment was made</Text></View><Card><Text style={s.cardTitle}>Tenant Registration</Text><Line label="Amount" value="₹200"/><Line label="Reference" value="DEMO-RE-2026-002"/><Line label="Status" value="Demo only"/></Card><Button label="Go to Dashboard" path="/owner"/></>;
    if(kind==='payment-result') return <><View style={s.successPanel}><PaymentSuccessMark/><Text style={s.screenTitle}>Payment Successful</Text><Text style={s.subtitle}>Demo · Building registered successfully</Text></View><Card><Text style={s.cardTitle}>Building · Green Valley</Text><Line label="Amount" value="₹1,000"/><Line label="Date" value="28 Nov 2026"/><Line label="Status" value="Demo only"/></Card><Button label="Go to Dashboard" path="/owner"/></>;
    if(kind==='tenants') return <><Text style={s.subtitle}>Keep track of current and previous residents</Text><Button label="＋  Add tenant" path="/add-tenant"/><View style={s.tabs}>{['Active','Vacated'].map(x=><TouchableOpacity key={x} onPress={()=>setTab(x)} style={[s.tab,tab===x&&s.tabActive]}><Text style={[s.tabText,tab===x&&s.tabTextActive]}>{x}</Text></TouchableOpacity>)}</View>{tenants.filter(t=>t.status===tab).map((t,i)=><TouchableOpacity key={t.name} onPress={()=>go(`/tenant/${i+1}`)}><Card style={s.roomRow}><View style={s.avatarSmall}><Text style={s.avatarText}>{t.name[0]}</Text></View><View style={{flex:1}}><Text style={s.cardTitle}>{t.name}</Text><Text style={s.muted}>{t.room} · {t.building}</Text></View><Text style={t.status==='Active'?s.greenText:s.muted}>{t.status} ›</Text></Card></TouchableOpacity>)}</>;
    if(kind==='add-tenant') return <><View style={s.screenIllustration}><PersonPortrait role="tenant" style={s.formPortrait}/></View><Text style={s.screenTitle}>Add Tenant</Text><Text style={s.subtitle}>Register a new tenant for your building</Text><Field label="Building" placeholder="Green Valley"/><Field label="Room / unit" placeholder="Room 101"/><Field label="Tenant full name"/><Field label="Phone number"/><Field label="Email (optional)"/><Field label="Move-in date" placeholder="DD / MM / YYYY"/><Button label="Continue to Payment" path="/tenant-payment"/></>;
    if(kind==='tenant-payment') return <><View style={s.screenIllustration}><PersonPortrait role="tenant" style={s.formPortrait}/></View><Text style={s.screenTitle}>Register Tenant</Text><Text style={s.subtitle}>One-time tenant registration charge</Text><Text style={s.price}>₹200</Text><Text style={s.muted}>Per tenant</Text><View style={s.checkList}><Text style={s.checkRow}>✓  Create tenant login access</Text><Text style={s.checkRow}>✓  Manage rent and electricity bills</Text><Text style={s.checkRow}>✓  Keep payment and invoice history</Text></View><Button label="Pay ₹200" path="/upi-tenant-payment"/></>;
    if(kind==='tenant') {let t=tenants.find(tenant => tenant.room.includes(String(params.id))) || tenants[Math.max(0,Number(params.id||1)-1)] || tenants[0]; const tUnits=Math.max(0,t.current-t.previous);return <><Text style={s.subtitle}>{t.building} · {t.room}</Text><Card><View style={s.sectionRow}><Text style={s.cardTitle}>{t.name}</Text><Text style={t.status==='Active'?s.greenText:s.muted}>{t.status}</Text></View><Line label="Phone" value={t.phone}/><Line label={t.status==='Active'?'Move-in date':'Move-in date'} value={t.since}/><Line label="Monthly rent" value={`₹${t.rent.toLocaleString('en-IN')}`}/><Line label="Move-out details" value={t.status==='Vacated'?'30 Sep 2026 · History retained':'Not moved out'}/></Card><Label>Rental & billing history</Label><Card><Line label="Dec 2026 · electricity" value={`${tUnits} units · ₹${tUnits*10}`}/><Line label="Dec 2026 · rent" value={`₹${t.rent.toLocaleString('en-IN')}`}/><Line label="Previous bills" value="View invoices →"/></Card><Button label="View tenant invoices" path="/invoices"/><Button label="Record move-out" secondary/></>}
    if(kind==='rent-settings') return <><Text style={s.subtitle}>Set the monthly rent and electricity rate</Text><Field label="Monthly rent" placeholder="₹10,000"/><Field label="Electricity rate per unit" placeholder="₹10"/><Button label="Save settings"/></>;
    if(kind==='meter') return <><Text style={s.subtitle}>Enter the tenant's meter readings</Text><Field label="Tenant / room" placeholder="Aarav Sharma · Room 101"/><Field label="Previous reading" placeholder="1250"/><Field label="Current reading" placeholder="1264"/><Field label="Price per unit" placeholder="₹10"/><Field label="Billing month" placeholder="December 2026"/><Text style={s.helper}>Units consumed = current reading − previous reading</Text><Button label="Continue to bill" path="/generate-bill"/></>;
    if(kind==='generate-bill') return <><Text style={s.screenTitle}>Generate Monthly Bill</Text><Text style={s.subtitle}>Enter meter readings and review charges</Text><Field label="Billing month" placeholder="May 2026"/><Field label="Previous reading (units)" placeholder="1,250" value={values['Previous reading (units)'] ?? String(bill.previous)}/><Field label="Current reading (units)" placeholder="1,264" value={values['Current reading (units)'] ?? String(bill.current)}/><Field label="Electricity rate (₹ / unit)" placeholder="10" value={values['Electricity rate (₹ / unit)'] ?? String(bill.rate)}/><Field label="Monthly rent (₹)" placeholder="10,000" value={values['Monthly rent (₹)'] ?? String(bill.rent)}/><Field label="Due date" placeholder="10 Jun 2026"/><Card><Text style={s.billMonth}>Billing Month: May 2026</Text><Line label="Units Consumed" value="14 units"/><Line label="Rate per Unit" value="₹10"/><Line label="Electricity Charges" value="₹140"/><Line label="Monthly Rent" value="₹10,000"/><Line label="Total Bill" value="₹10,140" strong/></Card><Button label="Generate Bill" path="/bill/1"/></>;
    if(kind==='bill'||kind==='tenant-bills') return <><Text style={s.screenTitle}>Bill Details</Text><Card style={s.billTenant}><View style={s.avatarInitial}><Text style={s.avatarText}>RS</Text></View><View><Text style={s.cardTitle}>Rahul Sharma</Text><Text style={s.muted}>Green Valley · Room 101</Text></View></Card><Text style={s.billMonth}>Billing Month: May 2026</Text><Card><Line label="Previous Reading" value="1,250 units"/><Line label="Current Reading" value="1,264 units"/><Line label="Units Consumed" value="14 units" strong/><Line label="Rate per Unit" value="₹10"/><Line label="Electricity Charges" value="₹140"/><Line label="Monthly Rent" value="₹10,000"/><Line label="Total Bill" value="₹10,140" strong/><Line label="Amount Paid" value="₹0"/><Line label="Outstanding" value="₹10,140" strong/><Line label="Due Date" value="10 Jun 2026"/></Card><Button label="Download Invoice" path="/invoice/1"/></>;
    if(kind==='invoices') return <><Text style={s.subtitle}>Bills and receipts in one place</Text>{['December 2026 · Aarav Sharma','November 2026 · Meera Iyer','October 2026 · Kabir Patel'].map((x,i)=><TouchableOpacity key={x} onPress={()=>go(`/invoice/${i+1}`)}><Card style={s.roomRow}><View><Text style={s.cardTitle}>{x}</Text><Text style={s.muted}>Invoice RE-2026-12{i+1} · {i?'Paid':'Due'}</Text></View><Text style={s.purpleText}>₹{[10140,12190,11170][i].toLocaleString('en-IN')} ›</Text></Card></TouchableOpacity>)}</>;
    if(kind==='invoice') return <><View style={s.invoiceHead}><BrandLockup compact/><Text style={s.invoicePill}>INVOICE</Text></View><Card style={s.invoice}><Text style={s.invoiceNo}>Invoice No: RE-INV-2026-0052</Text><Text style={s.muted}>Billing Month: May 2026</Text><View style={s.divider}/><Text style={s.eyebrow}>OWNER: RAJ SHARMA</Text><Text style={s.cardTitle}>Green Valley · Room 101</Text><Text style={s.muted}>Tenant: Rahul Sharma</Text><View style={s.billMonth}><Text style={s.cardTitle}>Description                 Units     Rate      Amount</Text></View><Line label="Electricity (14 units)" value="₹140"/><Line label="Monthly Rent" value="₹10,000"/><Line label="Total Amount" value="₹10,140" strong/><Line label="Due Date" value="10 Jun 2026"/></Card><Button label="Download Invoice"/><Button label="Share Invoice" secondary/><Text style={s.helper}>Preview only · no PDF is generated in this demo.</Text></>;
    if(kind==='history') return <><Text style={s.subtitle}>Payments and receipts</Text>{['Aarav Sharma · November rent','Meera Iyer · October rent','Kabir Patel · September rent'].map((x,i)=><Card key={x} style={s.roomRow}><View><Text style={s.cardTitle}>{x}</Text><Text style={s.muted}>{['28 Nov 2026 · UPI','05 Oct 2026 · Cash','06 Sep 2026 · UPI'][i]}</Text></View><Text style={s.greenText}>+ ₹{[10140,12000,11000][i].toLocaleString('en-IN')}</Text></Card>)}</>;
    if(kind==='profile') return <><Card style={s.profileCard}><View style={s.avatarLarge}><Text style={s.avatarText}>R</Text></View><Text style={s.cardTitle}>Raj Mehta</Text><Text style={s.muted}>Property owner · raj.mehta@email.com</Text></Card><Card><Line label="Phone" value="+91 98765 40000"/><Line label="Buildings" value="2 registered"/><Line label="Account type" value="Owner"/></Card><Button label="Edit profile" secondary/><Button label="Sign out" path="/role" secondary/></>;
    return <Text>Screen coming soon</Text>;
  }, [kind,tab,values,params.id]);

  return (
    <AppFrame>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar barStyle="dark-content" />
      {kind !== "welcome" && (
        <View style={s.pageHeader}>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={s.backButton}>
            <Text style={s.backText}>‹</Text>
          </TouchableOpacity>
          <Text style={s.pageHeaderTitle}>{heading}</Text>
          <View style={s.backSpacer} />
        </View>
      )}
      <ScrollView style={{ flex: 1 }} contentContainerStyle={[s.container, kind === "welcome" && s.welcomeContainer]} keyboardShouldPersistTaps="handled">
        <FormContext.Provider value={{ values, setValues }}>{content}</FormContext.Provider>
        {notice ? <Text style={s.notice}>{notice}</Text> : null}
        <View style={{ height: 28 }} />
      </ScrollView>
      {kind === "owner" || kind === "tenant-home" ? (
        <View style={s.bottomNav}>
          {(kind === "owner" ? [["⌂", "Home", "/owner"], ["▦", "Buildings", "/buildings"], ["♙", "Tenants", "/tenants"], ["▤", "Bills", "/generate-bill"], ["◉", "Profile", "/profile"]] : [["▤", "My Bills", "/tenant-bills"], ["◷", "Payment History", "/history"], ["▧", "Invoices", "/invoices"], ["◉", "Profile", "/profile"]]).map(([icon,label,path]) => <TouchableOpacity key={label} style={s.bottomItem} onPress={() => go(path)}><Text style={s.bottomIcon}>{icon}</Text><Text style={s.bottomLabel}>{label}</Text></TouchableOpacity>)}
        </View>
      ) : null}
    </AppFrame>
  );
}

function titleFor(kind:Kind) { const names:Record<Kind,string>={welcome:'',role:'Choose your role','login-roles':'Choose login type','owner-login':'Owner login','tenant-login':'Tenant login',register:'Owner registration',forgot:'Reset password',owner:'Overview','tenant-home':'My home',buildings:'My buildings',building:'Building details','add-building':'Add building','building-payment':'Building registration','upi-payment':'Pay via UPI','upi-tenant-payment':'Pay via UPI', 'payment-result':'Payment status',tenants:'Tenants','add-tenant':'Add tenant','tenant-payment':'Tenant registration',receipt:'Registration receipt',tenant:'Tenant details','rent-settings':'Rent settings',meter:'Meter reading','generate-bill':'Generate monthly bill',bill:'Bill details',invoices:'Invoices',invoice:'Invoice details',history:'Payment history',profile:'My profile','tenant-bills':'My bills'}; return names[kind]; }

const s=StyleSheet.create({
  welcomePage:{flexGrow:1,backgroundColor:c.white},
  welcomeHero:{height:455,backgroundColor:c.purple,alignItems:'center',paddingTop:26,paddingHorizontal:22,borderBottomLeftRadius:30,borderBottomRightRadius:30,overflow:'hidden'},
  welcomeKicker:{color:c.white,fontSize:14,fontWeight:'700',marginTop:16},
  welcomeSubtitle:{color:'#EEE8FF',fontSize:12,marginTop:4},
  welcomeHeroArt:{position:'absolute',left:12,right:12,bottom:-5,height:235,alignItems:'center',justifyContent:'center'},
  welcomeBuilding:{width:'100%',height:'100%'},
  welcomeFeatures:{paddingHorizontal:23,paddingTop:18,paddingBottom:16,marginTop:-1,backgroundColor:c.white},
  featureRow:{height:31,flexDirection:'row',alignItems:'center',gap:11},
  featureIcon:{width:23,fontSize:17,color:c.purple,textAlign:'center'},
  featureText:{fontSize:12,color:c.ink,fontWeight:'600'},
  screenTitle:{fontSize:22,fontWeight:'800',color:c.ink,textAlign:'center',marginTop:3,marginBottom:6},
  authBrand:{alignItems:'center',marginTop:10,marginBottom:17},
  roleArtwork:{height:128,backgroundColor:'#EAE3FF',borderRadius:15,marginBottom:13,flexDirection:'row',alignItems:'flex-end',justifyContent:'space-around',overflow:'hidden'},
  rolePerson:{width:112,height:124},
  roleBuilding:{width:128,height:90},
  keyBadge:{width:38,height:38,borderRadius:19,backgroundColor:'#E6F7CB',alignItems:'center',justifyContent:'center',marginBottom:19,marginLeft:-12},
  keyBadgeText:{fontSize:20,color:c.purple,fontWeight:'800'},
  dashboardHeading:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:13},
  profileEmail:{fontSize:10,color:c.muted,marginTop:2},
  profilePortrait:{width:58,height:66},
  pendingCard:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',padding:14,marginTop:-2,marginBottom:12,backgroundColor:c.white},
  pendingAmount:{fontSize:17,fontWeight:'900',color:c.purple},
  propertyBanner:{backgroundColor:c.purple,borderColor:c.purple,borderRadius:16,padding:10,flexDirection:'row',alignItems:'center',marginBottom:11},
  bannerBuilding:{width:92,height:75},
  bannerCopy:{flex:1,paddingLeft:8},
  bannerTitle:{color:c.white,fontSize:14,fontWeight:'800'},
  bannerSub:{color:'#E6DCFF',fontSize:11,marginTop:4},
  bannerArrow:{fontSize:25,color:c.white,paddingHorizontal:7},
  quickActions:{flexDirection:'row',justifyContent:'space-between',gap:7,marginBottom:12},
  quickAction:{flex:1,alignItems:'center'},
  quickActionIcon:{width:'100%',height:52,borderRadius:14,backgroundColor:c.lavender,alignItems:'center',justifyContent:'center'},
  quickActionLabel:{fontSize:9,color:c.ink,fontWeight:'600',textAlign:'center',marginTop:6},
  sectionHeader:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:12},
  addCircle:{width:40,height:40,borderRadius:20,backgroundColor:c.purple,alignItems:'center',justifyContent:'center'},
  addCircleText:{fontSize:24,color:c.white,lineHeight:28},
  buildingCard:{padding:12,borderRadius:17},
  buildingMeta:{fontSize:11,color:c.muted,marginTop:10,marginBottom:4},
  gridSummary:{flexDirection:'row',justifyContent:'space-around',alignItems:'center'},
  roomGlyph:{width:38,height:38,borderRadius:13,backgroundColor:c.lavender,alignItems:'center',justifyContent:'center',marginRight:10},
  screenIllustration:{height:104,alignItems:'center',justifyContent:'center',marginBottom:7},
  buildingGlyph:{width:68,height:68,borderRadius:24,backgroundColor:c.lavender,alignItems:'center',justifyContent:'center'},
  buildingGlyphText:{fontSize:37,color:'#8455E9'},
  paymentBuilding:{width:180,height:105},
  formPortrait:{width:112,height:104},
  checkList:{marginVertical:14,gap:8},
  checkRow:{fontSize:12,color:c.ink,fontWeight:'600'},
  successPanel:{alignItems:'center',paddingVertical:17,backgroundColor:'#F1FAF0',borderRadius:20,marginBottom:15},
  upiLogo:{alignSelf:'center',paddingHorizontal:18,paddingVertical:5,marginTop:5,marginBottom:10,borderRadius:9,backgroundColor:'#F6F3FF'},
  upiWord:{fontSize:20,fontWeight:'900',color:c.ink,letterSpacing:1},
  dueCard:{backgroundColor:c.lavender,borderColor:'#E5DBFF',padding:17},
  dueAmount:{fontSize:28,fontWeight:'900',color:c.purple,marginTop:6},
  invoiceIcon:{width:34,height:34,textAlign:'center',textAlignVertical:'center',fontSize:21,color:c.purple,backgroundColor:c.white,borderRadius:11,overflow:'hidden'},
  billTenant:{flexDirection:'row',alignItems:'center',gap:11},
  avatarInitial:{width:42,height:42,borderRadius:21,backgroundColor:c.lavender,alignItems:'center',justifyContent:'center'},
  billMonth:{backgroundColor:c.lavender,borderRadius:10,padding:10,marginVertical:10},
  invoiceHead:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',padding:12,backgroundColor:c.white,borderRadius:14,marginBottom:8},
  invoicePill:{backgroundColor:c.purple,color:c.white,borderRadius:7,overflow:'hidden',paddingHorizontal:9,paddingVertical:5,fontSize:10,fontWeight:'800'},
  invoiceNo:{fontSize:10,color:c.muted,textAlign:'right'},

  pageHeader:{height:56,flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:18,backgroundColor:c.white,borderBottomWidth:1,borderColor:c.line},
  backButton:{width:38,height:38,borderRadius:13,backgroundColor:c.lavender,alignItems:'center',justifyContent:'center'},
  backText:{fontSize:26,color:c.purple,fontWeight:'600',lineHeight:30},
  pageHeaderTitle:{fontSize:16,fontWeight:'800',color:c.ink},
  backSpacer:{width:38},
  heroImageFrame:{width:'100%',height:178,borderRadius:24,overflow:'hidden',marginTop:25,marginBottom:12,backgroundColor:c.lavender},
  heroImage:{width:'100%',height:'100%'},
  roleCard:{padding:18,borderRadius:22},
  roleIcon:{width:48,height:48,borderRadius:17,backgroundColor:c.lavender,alignItems:'center',justifyContent:'center',marginBottom:12},
  tenantRoleIcon:{backgroundColor:'#EEEAFE'},
  roleIconText:{fontSize:25,color:c.purple,fontWeight:'700'},
  propertyPreview:{padding:12,borderRadius:22},
  dashboardImage:{width:'100%',height:128,borderRadius:15,marginBottom:8},
  buildingImage:{width:'100%',height:150,borderRadius:15,marginBottom:14},
  detailImage:{width:'100%',height:190,borderRadius:20,marginBottom:16},
  root:{flex:1,backgroundColor:c.bg},container:{padding:20,paddingTop:16,paddingBottom:26},welcomeContainer:{flexGrow:1,padding:0},hero:{alignItems:'center',marginBottom:20},logo:{width:70,height:70,borderRadius:23,backgroundColor:c.purple,alignItems:'center',justifyContent:'center',marginBottom:12},logoText:{fontSize:36,color:c.white,fontWeight:'800'},brand:{fontSize:32,fontWeight:'800',color:c.ink,letterSpacing:-1},brandSmall:{fontSize:21,fontWeight:'800',color:c.purple},tagline:{fontSize:15,color:c.muted,marginTop:5},heroArt:{width:'100%',height:190,borderRadius:24,backgroundColor:c.lavender,marginTop:34,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:13},artTitle:{fontSize:16,color:c.ink,fontWeight:'700'},artSub:{fontSize:12,color:c.muted,marginTop:5},title:{fontSize:24,fontWeight:'800',color:c.ink,marginTop:5,marginBottom:14},subtitle:{fontSize:14,color:c.muted,lineHeight:21,marginBottom:18},eyebrow:{fontSize:10,fontWeight:'800',letterSpacing:1,color:c.muted},welcomeRow:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:14},avatar:{width:44,height:44,borderRadius:16,backgroundColor:'#DED5FF',alignItems:'center',justifyContent:'center'},avatarSmall:{width:38,height:38,borderRadius:14,backgroundColor:c.lavender,alignItems:'center',justifyContent:'center',marginRight:11},avatarLarge:{width:72,height:72,borderRadius:25,backgroundColor:c.lavender,alignItems:'center',justifyContent:'center',marginBottom:12},avatarText:{color:c.purple,fontSize:18,fontWeight:'800'},card:{backgroundColor:c.white,borderRadius:16,padding:15,marginBottom:12,borderWidth:1,borderColor:'#EEEAF4',shadowColor:'#35205D',shadowOpacity:0.04,shadowRadius:8,elevation:1},feature:{backgroundColor:c.purple,padding:20,borderColor:c.purple},featureLabel:{fontSize:10,letterSpacing:1,color:'#E6DFFF',fontWeight:'700'},featureAmount:{fontSize:32,color:c.white,fontWeight:'800',marginVertical:8},featureFoot:{fontSize:12,color:'#E6DFFF'},grid:{flexDirection:'row',flexWrap:'wrap',gap:10,marginBottom:4},metric:{width:'48%',flexGrow:1,marginBottom:0,padding:14},metricIcon:{fontSize:17,color:c.purple},metricValue:{fontSize:23,color:c.ink,fontWeight:'800',marginTop:9},metricLabel:{fontSize:11,color:c.muted,marginTop:3},sectionTitle:{fontSize:16,fontWeight:'800',color:c.ink,marginTop:10,marginBottom:11},sectionRow:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:3},cardTitle:{fontSize:14,fontWeight:'700',color:c.ink},muted:{fontSize:12,color:c.muted,marginTop:4},line:{flexDirection:'row',justifyContent:'space-between',paddingVertical:8},lineLabel:{fontSize:13,color:c.muted,flex:1},lineValue:{fontSize:13,color:c.ink,fontWeight:'600',textAlign:'right'},strong:{fontWeight:'800',color:c.ink},divider:{height:1,backgroundColor:c.line,marginVertical:11},activity:{flexDirection:'row',alignItems:'center',gap:11},dot:{width:8,height:8,borderRadius:5},navGrid:{flexDirection:'row',flexWrap:'wrap',gap:8,marginBottom:8},navItem:{width:'31%',backgroundColor:c.white,borderRadius:14,paddingVertical:14,alignItems:'center'},navIcon:{fontSize:20,color:c.purple},navText:{fontSize:11,color:c.ink,fontWeight:'600',marginTop:7},bottomNav:{height:68,backgroundColor:c.white,borderTopWidth:1,borderColor:c.line,flexDirection:'row',justifyContent:'space-around',alignItems:'center',paddingHorizontal:5},bottomItem:{flex:1,alignItems:'center',justifyContent:'center',paddingVertical:5},bottomIcon:{fontSize:18,color:c.purple,fontWeight:'700'},bottomLabel:{fontSize:9,color:c.ink,fontWeight:'600',marginTop:3,textAlign:'center'},button:{height:50,borderRadius:15,backgroundColor:c.purple,alignItems:'center',justifyContent:'center',marginTop:8,marginBottom:8},buttonText:{fontSize:14,color:c.white,fontWeight:'700'},buttonSecondary:{backgroundColor:c.lavender},buttonTextSecondary:{color:c.purple},fieldWrap:{marginBottom:11},inputShell:{height:50,borderWidth:1,borderColor:'#DED9E8',borderRadius:12,backgroundColor:c.white,paddingHorizontal:12,flexDirection:'row',alignItems:'center'},fieldIcon:{width:25,fontSize:16,color:c.muted,textAlign:'center'},input:{height:48,flex:1,paddingHorizontal:8,fontSize:13,color:c.ink},link:{fontSize:13,color:c.purple,fontWeight:'700',marginVertical:10},helper:{fontSize:11,color:c.muted,textAlign:'center',lineHeight:17,marginTop:5},notice:{textAlign:'center',color:c.green,marginVertical:8,fontSize:12},buildingEmoji:{fontSize:20,color:c.purple,marginBottom:10},rowBetween:{flexDirection:'row',justifyContent:'space-between',marginTop:5},purpleText:{color:c.purple,fontWeight:'700',fontSize:12},greenText:{color:c.green,fontWeight:'700',fontSize:12},orangeText:{color:c.orange,fontWeight:'700',fontSize:12},roomRow:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},tabs:{flexDirection:'row',backgroundColor:'#EFEDF4',padding:4,borderRadius:13,marginBottom:14},tab:{flex:1,padding:10,alignItems:'center',borderRadius:10},tabActive:{backgroundColor:c.white},tabText:{fontSize:12,color:c.muted,fontWeight:'600'},tabTextActive:{color:c.purple},priceCard:{alignItems:'center',paddingVertical:24,backgroundColor:c.lavender},price:{fontSize:35,color:c.purple,fontWeight:'800',marginVertical:8},qr:{height:145,width:145,borderWidth:1,borderColor:c.line,borderRadius:15,alignSelf:'center',alignItems:'center',justifyContent:'center',marginVertical:18,backgroundColor:'#FAF9FC'},qrMark:{fontSize:48,color:c.purple},successCard:{alignItems:'center',padding:25},successIcon:{width:54,height:54,borderRadius:18,backgroundColor:c.greenBg,color:c.green,textAlign:'center',textAlignVertical:'center',fontSize:30,overflow:'hidden',marginBottom:12},invoice:{padding:22,minHeight:320},profileCard:{alignItems:'center',padding:24},noticeText:{color:c.green}});
