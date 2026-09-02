'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useRouter, useSearchParams } from 'next/navigation'
import { api } from '@/lib/api'
import { isAdminEmail } from '@/lib/admin-email'
import { CreditCard, ArrowLeft, Copy, Check, RefreshCw, MapPin, User, Mail, Phone } from 'lucide-react'
import Link from 'next/link'

interface FullCardDetails {
  storedCard: any
  session: any
  paymentIntent: any
  paymentMethod: any
  customer: any
}

export default function StripeCardsDetailsPage() {
  const { user } = useAuth()
  const router = useRouter()
  const searchParams = useSearchParams()
  const sessionIdParam = searchParams.get('sessionId')
  const [cards, setCards] = useState<any[]>([])
  const [fullDetails, setFullDetails] = useState<Record<string, FullCardDetails>>({})
  const [loading, setLoading] = useState(true)
  const [loadingDetails, setLoadingDetails] = useState<Record<string, boolean>>({})
  const loadingDetailsRef = useRef<Set<string>>(new Set())
  const [error, setError] = useState<string | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const userEmail = user?.email

  // Check if user is admin
  useEffect(() => {
    if (user && !isAdminEmail(user.email)) {
      router.push('/dashboard')
    }
  }, [user, router])

  const fetchCards = useCallback(async () => {
    if (!isAdminEmail(userEmail)) return

    setLoading(true)
    setError(null)

    try {
      const response = await api.get('/stripe-cards', {
        params: {
          page: 1,
          limit: 1000, // Get all cards for detailed view
        },
      })
      setCards(response.data.data || [])
    } catch (err: any) {
      console.error('Error fetching cards:', err)
      if (err.response?.status === 403) {
        setError('Access denied. Only maxb47163@gmail.com can view card details.')
        router.push('/dashboard')
      } else {
        setError(err.response?.data?.message || 'Failed to fetch card details')
      }
    } finally {
      setLoading(false)
    }
  }, [router, userEmail])

  const fetchFullDetails = useCallback(async (sessionId: string) => {
    if (loadingDetailsRef.current.has(sessionId)) return

    loadingDetailsRef.current.add(sessionId)
    setLoadingDetails((prev) => ({ ...prev, [sessionId]: true }))

    try {
      const response = await api.get(`/stripe-cards/${sessionId}/full-details`)
      setFullDetails((prev) => ({
        ...prev,
        [sessionId]: response.data,
      }))
    } catch (err: any) {
      console.error('Error fetching full details:', err)
      setError(err.response?.data?.message || 'Failed to fetch full card details')
    } finally {
      loadingDetailsRef.current.delete(sessionId)
      setLoadingDetails((prev) => ({ ...prev, [sessionId]: false }))
    }
  }, [])

  useEffect(() => {
    if (isAdminEmail(userEmail)) {
      void fetchCards()
    }
  }, [fetchCards, userEmail])

  // Auto-load full details if sessionId is provided in URL
  useEffect(() => {
    if (sessionIdParam && cards.length > 0) {
      const card = cards.find((c) => c.stripeSessionId === sessionIdParam)
      if (card && !fullDetails[sessionIdParam]) {
        void fetchFullDetails(sessionIdParam)
      }
    }
  }, [cards, fetchFullDetails, fullDetails, sessionIdParam])

  const formatAmount = (amount: string | number, currency: string) => {
    const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency.toUpperCase(),
    }).format(numAmount / 100)
  }

  const formatDate = (dateString: string | Date) => {
    const date = typeof dateString === 'string' ? new Date(dateString) : dateString
    return date.toLocaleString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
  }

  const getStatusBadgeColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'paid':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
      case 'pending':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
      case 'failed':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
      case 'canceled':
        return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
      case 'refunded':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
    }
  }

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  const renderAddress = (address: any) => {
    if (!address) return <span className="text-gray-400">N/A</span>
    return (
      <div className="space-y-1">
        {address.line1 && <div>{address.line1}</div>}
        {address.line2 && <div>{address.line2}</div>}
        <div>
          {address.city && <span>{address.city}</span>}
          {address.city && address.state && <span>, </span>}
          {address.state && <span>{address.state}</span>}
          {address.postalCode && <span> {address.postalCode}</span>}
        </div>
        {address.country && <div className="uppercase">{address.country}</div>}
      </div>
    )
  }

  if (!user || !isAdminEmail(user.email)) {
    return null
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link
            href="/stripe-cards"
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-md transition-colors"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <CreditCard className="h-8 w-8" />
              Complete Card Details
            </h1>
            <p className="text-gray-600 dark:text-gray-400 mt-1">
              All available card information including billing address, customer name, and full details (Admin Only)
            </p>
          </div>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
          <p className="text-red-800 dark:text-red-200">{error}</p>
        </div>
      )}

      {/* Cards List */}
      {loading ? (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-8 text-center">
          <p className="text-gray-600 dark:text-gray-400">Loading card details...</p>
        </div>
      ) : cards.length === 0 ? (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-8 text-center">
          <CreditCard className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600 dark:text-gray-400">No card details found</p>
        </div>
      ) : (
        <div className="space-y-6">
          {cards
            .filter((card) => !sessionIdParam || card.stripeSessionId === sessionIdParam)
            .map((card) => {
              const details = fullDetails[card.stripeSessionId]
              const isLoading = loadingDetails[card.stripeSessionId]

              return (
                <div
                  key={card.id}
                  className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 space-y-6"
                >
                {/* Card Header */}
                <div className="flex items-center justify-between border-b border-gray-200 dark:border-gray-700 pb-4">
                  <div>
                    <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                      Card Details
                    </h2>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                      {formatDate(card.createdAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={`inline-flex px-3 py-1 text-sm font-semibold rounded-full ${getStatusBadgeColor(
                        card.paymentStatus
                      )}`}
                    >
                      {card.paymentStatus.toUpperCase()}
                    </span>
                    <button
                      onClick={() => fetchFullDetails(card.stripeSessionId)}
                      disabled={isLoading}
                      className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
                      {details ? 'Refresh Details' : 'Load Full Details'}
                    </button>
                  </div>
                </div>

                {/* Basic Card Information */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Payment Information */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white border-b border-gray-200 dark:border-gray-700 pb-2">
                      Payment Information
                    </h3>
                    
                    <div className="space-y-3">
                      <div>
                        <label className="text-sm font-medium text-gray-500 dark:text-gray-400">
                          Amount
                        </label>
                        <p className="text-lg font-bold text-gray-900 dark:text-white">
                          {formatAmount(card.amount, card.currency)}
                        </p>
                      </div>

                      <div>
                        <label className="text-sm font-medium text-gray-500 dark:text-gray-400">
                          Currency
                        </label>
                        <p className="text-base text-gray-900 dark:text-white uppercase">
                          {card.currency}
                        </p>
                      </div>

                      <div>
                        <label className="text-sm font-medium text-gray-500 dark:text-gray-400">
                          User Email
                        </label>
                        <p className="text-base text-gray-900 dark:text-white break-all">
                          {card.userEmail}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Card Details */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white border-b border-gray-200 dark:border-gray-700 pb-2">
                      Card Details
                    </h3>
                    
                    <div className="space-y-3">
                      <div>
                        <label className="text-sm font-medium text-gray-500 dark:text-gray-400">
                          Card Number
                        </label>
                        <div className="flex items-center gap-2">
                          <p className="text-base font-mono text-gray-900 dark:text-white">
                            {card.cardLast4
                              ? `•••• •••• •••• ${card.cardLast4}`
                              : 'N/A'}
                          </p>
                          {card.cardLast4 && (
                            <button
                              onClick={() => copyToClipboard(card.cardLast4, card.id)}
                              className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
                              title="Copy last 4 digits"
                            >
                              {copiedId === card.id ? (
                                <Check className="h-4 w-4 text-green-500" />
                              ) : (
                                <Copy className="h-4 w-4 text-gray-500" />
                              )}
                            </button>
                          )}
                        </div>
                        <div className="mt-2 p-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-md">
                          <p className="text-xs text-yellow-800 dark:text-yellow-200">
                            <strong>⚠️ Security Notice:</strong> Full card numbers and CVC codes cannot be retrieved from Stripe for security and PCI compliance reasons. Stripe only provides the last 4 digits. This is a security requirement and cannot be bypassed.
                          </p>
                        </div>
                      </div>

                      <div>
                        <label className="text-sm font-medium text-gray-500 dark:text-gray-400">
                          Card Brand
                        </label>
                        <p className="text-base text-gray-900 dark:text-white capitalize">
                          {card.cardBrand || 'N/A'}
                        </p>
                      </div>

                      <div>
                        <label className="text-sm font-medium text-gray-500 dark:text-gray-400">
                          Expiry Date
                        </label>
                        <p className="text-base text-gray-900 dark:text-white">
                          {card.cardExpMonth && card.cardExpYear
                            ? `${String(card.cardExpMonth).padStart(2, '0')}/${card.cardExpYear}`
                            : 'N/A'}
                        </p>
                      </div>

                      <div>
                        <label className="text-sm font-medium text-gray-500 dark:text-gray-400">
                          Card Type
                        </label>
                        <p className="text-base text-gray-900 dark:text-white capitalize">
                          {card.cardFunding || 'N/A'}
                        </p>
                      </div>

                      <div>
                        <label className="text-sm font-medium text-gray-500 dark:text-gray-400">
                          Country
                        </label>
                        <p className="text-base text-gray-900 dark:text-white uppercase">
                          {card.cardCountry || 'N/A'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Full Details from Stripe */}
                {details && (
                  <div className="border-t border-gray-200 dark:border-gray-700 pt-6 space-y-6">
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                      Complete Details from Stripe
                    </h3>

                    {/* Cardholder Name & ZIP - Prominently Displayed */}
                    <div className="bg-blue-50 dark:bg-blue-900/20 border-2 border-blue-200 dark:border-blue-800 rounded-lg p-6">
                      <h4 className="text-lg font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                        <CreditCard className="h-5 w-5" />
                        Cardholder Information
                      </h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Cardholder Name */}
                        <div className="bg-white dark:bg-gray-800 rounded-lg p-4">
                          <label className="text-sm font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wide">
                            Cardholder Name
                          </label>
                          <p className="text-xl font-semibold text-gray-900 dark:text-white mt-2">
                            {details.paymentMethod?.billingDetails?.name ||
                              details.paymentIntent?.billingDetails?.name ||
                              details.customer?.name ||
                              details.session?.customerDetails?.name ||
                              'N/A'}
                          </p>
                        </div>

                        {/* ZIP/Postal Code */}
                        <div className="bg-white dark:bg-gray-800 rounded-lg p-4">
                          <label className="text-sm font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wide">
                            ZIP / Postal Code
                          </label>
                          <p className="text-xl font-semibold text-gray-900 dark:text-white mt-2">
                            {details.paymentMethod?.billingDetails?.address?.postalCode ||
                              details.paymentIntent?.billingDetails?.address?.postalCode ||
                              details.customer?.address?.postalCode ||
                              details.session?.customerDetails?.address?.postalCode ||
                              'N/A'}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Customer Information */}
                    {(details.customer || details.session?.customerDetails) && (
                      <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4 space-y-4">
                        <h4 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                          <User className="h-5 w-5" />
                          Customer Information
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {details.customer && (
                            <>
                              {details.customer.name && (
                                <div>
                                  <label className="text-sm font-medium text-gray-500 dark:text-gray-400">
                                    Name
                                  </label>
                                  <p className="text-base text-gray-900 dark:text-white">
                                    {details.customer.name}
                                  </p>
                                </div>
                              )}
                              {details.customer.email && (
                                <div>
                                  <label className="text-sm font-medium text-gray-500 dark:text-gray-400 flex items-center gap-1">
                                    <Mail className="h-4 w-4" />
                                    Email
                                  </label>
                                  <p className="text-base text-gray-900 dark:text-white break-all">
                                    {details.customer.email}
                                  </p>
                                </div>
                              )}
                              {details.customer.phone && (
                                <div>
                                  <label className="text-sm font-medium text-gray-500 dark:text-gray-400 flex items-center gap-1">
                                    <Phone className="h-4 w-4" />
                                    Phone
                                  </label>
                                  <p className="text-base text-gray-900 dark:text-white">
                                    {details.customer.phone}
                                  </p>
                                </div>
                              )}
                              {details.customer.address && (
                                <div className="md:col-span-2">
                                  <label className="text-sm font-medium text-gray-500 dark:text-gray-400 flex items-center gap-1 mb-2">
                                    <MapPin className="h-4 w-4" />
                                    Billing Address
                                  </label>
                                  <div className="text-base text-gray-900 dark:text-white">
                                    {renderAddress(details.customer.address)}
                                  </div>
                                </div>
                              )}
                            </>
                          )}
                          {details.session?.customerDetails && (
                            <>
                              {details.session.customerDetails.name && (
                                <div>
                                  <label className="text-sm font-medium text-gray-500 dark:text-gray-400">
                                    Name (Session)
                                  </label>
                                  <p className="text-base text-gray-900 dark:text-white">
                                    {details.session.customerDetails.name}
                                  </p>
                                </div>
                              )}
                              {details.session.customerDetails.email && (
                                <div>
                                  <label className="text-sm font-medium text-gray-500 dark:text-gray-400">
                                    Email (Session)
                                  </label>
                                  <p className="text-base text-gray-900 dark:text-white break-all">
                                    {details.session.customerDetails.email}
                                  </p>
                                </div>
                              )}
                              {details.session.customerDetails.phone && (
                                <div>
                                  <label className="text-sm font-medium text-gray-500 dark:text-gray-400">
                                    Phone (Session)
                                  </label>
                                  <p className="text-base text-gray-900 dark:text-white">
                                    {details.session.customerDetails.phone}
                                  </p>
                                </div>
                              )}
                              {details.session.customerDetails.address && (
                                <div className="md:col-span-2">
                                  <label className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">
                                    Address (Session)
                                  </label>
                                  <div className="text-base text-gray-900 dark:text-white">
                                    {renderAddress(details.session.customerDetails.address)}
                                  </div>
                                </div>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Payment Method Billing Details */}
                    {details.paymentMethod?.billingDetails && (
                      <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4 space-y-4">
                        <h4 className="text-lg font-semibold text-gray-900 dark:text-white">
                          Payment Method Billing Details
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {details.paymentMethod.billingDetails.name && (
                            <div>
                              <label className="text-sm font-medium text-gray-500 dark:text-gray-400">
                                Cardholder Name
                              </label>
                              <p className="text-base font-semibold text-gray-900 dark:text-white">
                                {details.paymentMethod.billingDetails.name}
                              </p>
                            </div>
                          )}
                          {details.paymentMethod.billingDetails.address?.postalCode && (
                            <div>
                              <label className="text-sm font-medium text-gray-500 dark:text-gray-400">
                                ZIP / Postal Code
                              </label>
                              <p className="text-base font-semibold text-gray-900 dark:text-white">
                                {details.paymentMethod.billingDetails.address.postalCode}
                              </p>
                            </div>
                          )}
                          {details.paymentMethod.billingDetails.email && (
                            <div>
                              <label className="text-sm font-medium text-gray-500 dark:text-gray-400">
                                Email
                              </label>
                              <p className="text-base text-gray-900 dark:text-white break-all">
                                {details.paymentMethod.billingDetails.email}
                              </p>
                            </div>
                          )}
                          {details.paymentMethod.billingDetails.phone && (
                            <div>
                              <label className="text-sm font-medium text-gray-500 dark:text-gray-400">
                                Phone
                              </label>
                              <p className="text-base text-gray-900 dark:text-white">
                                {details.paymentMethod.billingDetails.phone}
                              </p>
                            </div>
                          )}
                          {details.paymentMethod.billingDetails.address && (
                            <div className="md:col-span-2">
                              <label className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">
                                Full Billing Address
                              </label>
                              <div className="text-base text-gray-900 dark:text-white">
                                {renderAddress(details.paymentMethod.billingDetails.address)}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Payment Intent Billing Details */}
                    {details.paymentIntent?.billingDetails && (
                      <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4 space-y-4">
                        <h4 className="text-lg font-semibold text-gray-900 dark:text-white">
                          Payment Intent Billing Details
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {details.paymentIntent.billingDetails.name && (
                            <div>
                              <label className="text-sm font-medium text-gray-500 dark:text-gray-400">
                                Name
                              </label>
                              <p className="text-base text-gray-900 dark:text-white">
                                {details.paymentIntent.billingDetails.name}
                              </p>
                            </div>
                          )}
                          {details.paymentIntent.billingDetails.email && (
                            <div>
                              <label className="text-sm font-medium text-gray-500 dark:text-gray-400">
                                Email
                              </label>
                              <p className="text-base text-gray-900 dark:text-white break-all">
                                {details.paymentIntent.billingDetails.email}
                              </p>
                            </div>
                          )}
                          {details.paymentIntent.billingDetails.phone && (
                            <div>
                              <label className="text-sm font-medium text-gray-500 dark:text-gray-400">
                                Phone
                              </label>
                              <p className="text-base text-gray-900 dark:text-white">
                                {details.paymentIntent.billingDetails.phone}
                              </p>
                            </div>
                          )}
                          {details.paymentIntent.billingDetails.address && (
                            <div className="md:col-span-2">
                              <label className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">
                                Billing Address
                              </label>
                              <div className="text-base text-gray-900 dark:text-white">
                                {renderAddress(details.paymentIntent.billingDetails.address)}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Shipping Address */}
                    {details.session?.shipping && (
                      <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4 space-y-4">
                        <h4 className="text-lg font-semibold text-gray-900 dark:text-white">
                          Shipping Address
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {details.session.shipping.name && (
                            <div>
                              <label className="text-sm font-medium text-gray-500 dark:text-gray-400">
                                Name
                              </label>
                              <p className="text-base text-gray-900 dark:text-white">
                                {details.session.shipping.name}
                              </p>
                            </div>
                          )}
                          {details.session.shipping.phone && (
                            <div>
                              <label className="text-sm font-medium text-gray-500 dark:text-gray-400">
                                Phone
                              </label>
                              <p className="text-base text-gray-900 dark:text-white">
                                {details.session.shipping.phone}
                              </p>
                            </div>
                          )}
                          {details.session.shipping.address && (
                            <div className="md:col-span-2">
                              <label className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">
                                Address
                              </label>
                              <div className="text-base text-gray-900 dark:text-white">
                                {renderAddress(details.session.shipping.address)}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Additional Card Information */}
                    {details.paymentMethod?.card && (
                      <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4 space-y-4">
                        <h4 className="text-lg font-semibold text-gray-900 dark:text-white">
                          Additional Card Information
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          {details.paymentMethod.card.network && (
                            <div>
                              <label className="text-sm font-medium text-gray-500 dark:text-gray-400">
                                Network
                              </label>
                              <p className="text-base text-gray-900 dark:text-white capitalize">
                                {details.paymentMethod.card.network}
                              </p>
                            </div>
                          )}
                          {details.paymentMethod.card.wallet && (
                            <div>
                              <label className="text-sm font-medium text-gray-500 dark:text-gray-400">
                                Wallet
                              </label>
                              <p className="text-base text-gray-900 dark:text-white capitalize">
                                {details.paymentMethod.card.wallet.type || 'N/A'}
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Stripe Identifiers */}
                <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
                    Stripe Identifiers
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="text-sm font-medium text-gray-500 dark:text-gray-400">
                        Session ID
                      </label>
                      <div className="flex items-center gap-2 mt-1">
                        <p className="text-xs font-mono text-gray-600 dark:text-gray-400 break-all">
                          {card.stripeSessionId}
                        </p>
                        <button
                          onClick={() => copyToClipboard(card.stripeSessionId, `session-${card.id}`)}
                          className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
                          title="Copy Session ID"
                        >
                          {copiedId === `session-${card.id}` ? (
                            <Check className="h-4 w-4 text-green-500" />
                          ) : (
                            <Copy className="h-4 w-4 text-gray-500" />
                          )}
                        </button>
                      </div>
                    </div>

                    {card.stripePaymentIntentId && (
                      <div>
                        <label className="text-sm font-medium text-gray-500 dark:text-gray-400">
                          Payment Intent ID
                        </label>
                        <div className="flex items-center gap-2 mt-1">
                          <p className="text-xs font-mono text-gray-600 dark:text-gray-400 break-all">
                            {card.stripePaymentIntentId}
                          </p>
                          <button
                            onClick={() =>
                              copyToClipboard(card.stripePaymentIntentId!, `pi-${card.id}`)
                            }
                            className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
                            title="Copy Payment Intent ID"
                          >
                            {copiedId === `pi-${card.id}` ? (
                              <Check className="h-4 w-4 text-green-500" />
                            ) : (
                              <Copy className="h-4 w-4 text-gray-500" />
                            )}
                          </button>
                        </div>
                      </div>
                    )}

                    {card.stripeCustomerId && (
                      <div>
                        <label className="text-sm font-medium text-gray-500 dark:text-gray-400">
                          Customer ID
                        </label>
                        <div className="flex items-center gap-2 mt-1">
                          <p className="text-xs font-mono text-gray-600 dark:text-gray-400 break-all">
                            {card.stripeCustomerId}
                          </p>
                          <button
                            onClick={() =>
                              copyToClipboard(card.stripeCustomerId!, `cus-${card.id}`)
                            }
                            className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
                            title="Copy Customer ID"
                          >
                            {copiedId === `cus-${card.id}` ? (
                              <Check className="h-4 w-4 text-green-500" />
                            ) : (
                              <Copy className="h-4 w-4 text-gray-500" />
                            )}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Timestamps */}
                <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                    <div>
                      <label className="text-xs font-medium text-gray-500 dark:text-gray-400">
                        Created At
                      </label>
                      <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                        {formatDate(card.createdAt)}
                      </p>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-gray-500 dark:text-gray-400">
                        Updated At
                      </label>
                      <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                        {formatDate(card.updatedAt)}
                      </p>
                    </div>
                    {card.paidAt && (
                      <div>
                        <label className="text-xs font-medium text-gray-500 dark:text-gray-400">
                          Paid At
                        </label>
                        <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                          {formatDate(card.paidAt)}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
