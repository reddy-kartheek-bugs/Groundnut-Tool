/**
 * Utility functions for Indian WhatsApp phone formatting and localized WhatsApp message generation.
 */

export function formatIndianPhoneNumber(phone?: string | null): string {
  if (!phone) return ''
  const digits = phone.replace(/\D/g, '')
  if (digits.length === 10) {
    return `91${digits}`
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return `91${digits.slice(1)}`
  }
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits
  }
  return digits
}

export function getWhatsAppShareUrl(phone: string | null | undefined, message: string): string {
  const cleanPhone = formatIndianPhoneNumber(phone)
  const encodedText = encodeURIComponent(message)
  if (cleanPhone) {
    return `https://wa.me/${cleanPhone}?text=${encodedText}`
  }
  return `https://wa.me/?text=${encodedText}`
}

export interface PurchasePattiMessageData {
  businessName?: string
  purchaseNumber: string
  date: string
  supplierName: string
  supplierPhone?: string | null
  variety: string
  quality?: string | null
  stockState: 'RAW' | 'PROCESSED'
  actualKg: number
  equivalentBags: number
  ratePerBag: number
  grossTotal: number
  amountPaid: number
  balanceDue: number
  sampleCrackingPercentage?: number | null
}

export function buildPurchasePattiWhatsAppMessage(
  data: PurchasePattiMessageData,
  locale: 'en' | 'te' = 'te'
): string {
  const isTe = locale === 'te'
  const isRaw = data.stockState === 'RAW'

  const lines: string[] = [
    `*${data.businessName || (isTe ? 'వేరుశనగ కొనుగోలు పట్టీ' : 'GROUNDNUT PURCHASE PATTI')}*`,
    `📋 *${isTe ? 'పట్టీ నంబర్' : 'Patti No'}*: ${data.purchaseNumber}`,
    `📅 *${isTe ? 'తేదీ' : 'Date'}*: ${data.date}`,
    `👤 *${isTe ? 'రైతు / సరఫరాదారు' : 'Farmer / Supplier'}*: ${data.supplierName}`,
    `─────────────────`,
    `🌱 *${isTe ? 'సరుకు రకం' : 'Commodity'}*: ${data.variety}${data.quality ? ` (${data.quality})` : ''}`,
    `⚖️ *${isTe ? 'నికర బరువు' : 'Net Weight'}*: ${data.actualKg.toLocaleString('en-IN')} kg`,
    `🎒 *${isTe ? 'బస్తాలు' : 'Bags'}*: ${data.equivalentBags} ${isTe ? 'బస్తాలు' : 'bags'} (${isRaw ? '43kg ref' : '50kg ref'})`,
  ]

  if (data.sampleCrackingPercentage !== null && data.sampleCrackingPercentage !== undefined) {
    lines.push(`🔬 *${isTe ? '100g శాంపిల్ దిగుబడి' : 'Cracking Yield'}*: ${data.sampleCrackingPercentage}%`)
  }

  lines.push(
    `💰 *${isTe ? 'ధర' : 'Rate'}*: ₹${data.ratePerBag.toLocaleString('en-IN')}/${isTe ? 'బస్తా' : 'bag'}`,
    `─────────────────`,
    `💵 *${isTe ? 'మొత్తం విలువ' : 'Gross Total'}*: ₹${data.grossTotal.toLocaleString('en-IN')}`,
    `✅ *${isTe ? 'చెల్లించిన మొత్తం' : 'Advance / Paid'}*: ₹${data.amountPaid.toLocaleString('en-IN')}`,
    `⚠️ *${isTe ? 'మిగిలిన బ్యాలెన్స్' : 'Balance Due'}*: ₹${data.balanceDue.toLocaleString('en-IN')}`,
    `─────────────────`,
    isTe ? `🙏 _ధన్యవాదాలు!_` : `🙏 _Thank you for your business!_`
  )

  return lines.join('\n')
}

export interface PaymentReceiptMessageData {
  businessName?: string
  receiptNumber?: string
  date: string
  partyName: string
  partyType: 'FARMER' | 'CUSTOMER' | 'SUPPLIER'
  amount: number
  paymentMethod: string
  reference?: string | null
  remainingBalance?: number | null
}

export function buildPaymentReceiptWhatsAppMessage(
  data: PaymentReceiptMessageData,
  locale: 'en' | 'te' = 'te'
): string {
  const isTe = locale === 'te'
  const isFarmer = data.partyType === 'FARMER' || data.partyType === 'SUPPLIER'

  const lines: string[] = [
    `*${data.businessName || (isTe ? 'చెల్లింపు రసీదు' : 'PAYMENT RECEIPT')}*`,
    `📅 *${isTe ? 'తేదీ' : 'Date'}*: ${data.date}`,
    `👤 *${isFarmer ? (isTe ? 'రైతు / సరఫరాదారు' : 'Farmer / Supplier') : (isTe ? 'ఖాతాదారుడు' : 'Customer')}*: ${data.partyName}`,
    `─────────────────`,
    `💵 *${isTe ? 'చెల్లించిన మొత్తం' : 'Amount Paid'}*: ₹${data.amount.toLocaleString('en-IN')}`,
    `💳 *${isTe ? 'చెల్లింపు విధానం' : 'Payment Mode'}*: ${data.paymentMethod}`,
  ]

  if (data.reference) {
    lines.push(`📝 *${isTe ? 'రెఫరెన్స్' : 'Reference'}*: ${data.reference}`)
  }

  if (data.remainingBalance !== null && data.remainingBalance !== undefined) {
    lines.push(
      `─────────────────`,
      `⚠️ *${isTe ? 'మిగిలిన నికర బ్యాలెన్స్' : 'Remaining Balance'}*: ₹${data.remainingBalance.toLocaleString('en-IN')}`
    )
  }

  lines.push(
    `─────────────────`,
    isTe ? `🙏 _చెల్లింపు నమోదు చేయబడింది. ధన్యవాదాలు!_` : `🙏 _Payment recorded successfully. Thank you!_`
  )

  return lines.join('\n')
}

export interface StatementMessageData {
  businessName?: string
  contactName: string
  contactType: 'CUSTOMER' | 'FARMER' | 'BOTH' | string
  totalBilledOrSupplied: number
  totalPaid: number
  netBalanceDue: number
  asOfDate: string
  statementUrl: string
  upiId?: string | null
}

export function buildStatementWhatsAppMessage(
  data: StatementMessageData,
  locale: 'en' | 'te' = 'te'
): string {
  const isTe = locale === 'te'
  const isFarmer = data.contactType === 'FARMER'

  const lines: string[] = [
    `*${data.businessName || (isTe ? 'శ్రీ లక్ష్మి గ్రౌండ్‌నట్స్' : 'Groundnut Trading')}*`,
    `📊 *${isFarmer ? (isTe ? 'రైతు ఖాతా పట్టీ (Passbook)' : 'Farmer Account Passbook') : (isTe ? 'ఖాతాదారుని పట్టీ (Statement)' : 'Customer Account Statement')}*`,
    `👤 *${isTe ? 'పేరు' : 'Name'}*: ${data.contactName}`,
    `📅 *${isTe ? 'తేదీ నాటికి' : 'As of'}*: ${data.asOfDate}`,
    `─────────────────`,
    isFarmer
      ? `📦 *${isTe ? 'మొత్తం సరఫరా చేసిన విలువ' : 'Total Supplied'}*: ₹${data.totalBilledOrSupplied.toLocaleString('en-IN')}`
      : `📦 *${isTe ? 'మొత్తం అమ్మకాలు' : 'Total Billed'}*: ₹${data.totalBilledOrSupplied.toLocaleString('en-IN')}`,
    `💵 *${isTe ? 'మొత్తం అందిన/చెల్లించిన పేమెంట్లు' : 'Total Paid'}*: ₹${data.totalPaid.toLocaleString('en-IN')}`,
    `⚠️ *${isTe ? 'మిగిలిన నికర బ్యాలెన్స్' : 'Net Balance Due'}*: *₹${data.netBalanceDue.toLocaleString('en-IN')}*`,
    `─────────────────`,
  ]

  if (!isFarmer && data.upiId && data.netBalanceDue > 0) {
    lines.push(`📲 *${isTe ? 'తక్షణ UPI ID' : 'Direct UPI ID'}*: \`${data.upiId}\``)
  }

  lines.push(
    `🔗 *${isTe ? 'పూర్తి ఖాతా వివరాలు మరియు లెక్కలు చూడటానికి క్లిక్ చేయండి:' : 'Click below to view your full passbook & ledger:'}*`,
    data.statementUrl,
    `─────────────────`,
    isTe ? `🙏 _ధన్యవాదాలు!_` : `🙏 _Thank you!_`
  )

  return lines.join('\n')
}

export interface PaymentReminderMessageData {
  businessName?: string
  customerName: string
  amountDue: number
  daysOverdue?: number
  statementUrl?: string
  upiId?: string | null
}

export function buildPaymentReminderWhatsAppMessage(
  data: PaymentReminderMessageData,
  locale: 'en' | 'te' = 'te'
): string {
  const isTe = locale === 'te'

  const lines: string[] = [
    `*${data.businessName || (isTe ? 'శ్రీ లక్ష్మి గ్రౌండ్‌నట్స్' : 'Groundnut Trading')}*`,
    `🔔 *${isTe ? 'బాకీ చెల్లింపు రిమైండర్ (Payment Reminder)' : 'Payment Reminder'}*`,
    `నమస్కారం ${data.customerName} గారు,`,
    `మీ వేరుశనగ కొనుగోలుకు సంబంధించిన బాకీ మొత్తం క్రింది విధంగా ఉంది:`,
    `─────────────────`,
    `⚠️ *${isTe ? 'చెల్లించవలసిన మొత్తం' : 'Amount Due'}*: *₹${data.amountDue.toLocaleString('en-IN')}*`,
  ]

  if (data.daysOverdue !== undefined && data.daysOverdue > 0) {
    lines.push(`⏳ *${isTe ? 'గడువు దాటిన రోజులు' : 'Days Overdue'}*: ${data.daysOverdue} ${isTe ? 'రోజులు' : 'days'}`)
  }

  if (data.upiId) {
    lines.push(
      `📲 *${isTe ? 'UPI ద్వారా చెల్లించడానికి UPI ID' : 'Pay via UPI to'}*: \`${data.upiId}\``
    )
  }

  if (data.statementUrl) {
    lines.push(
      `─────────────────`,
      `🔗 *${isTe ? 'మీ పూర్తి బిల్లులు మరియు UPI QR కోడ్ కోసం ఈ లింక్ ఓపెన్ చేయండి:' : 'View detailed bills and scan UPI QR code here:'}*`,
      data.statementUrl
    )
  }

  lines.push(
    `─────────────────`,
    isTe ? `దయచేసి త్వరగా చెల్లించవలసిందిగా కోరుచున్నాము. ధన్యవాదాలు!` : `Kindly arrange payment at your earliest convenience. Thank you!`
  )

  return lines.join('\n')
}
