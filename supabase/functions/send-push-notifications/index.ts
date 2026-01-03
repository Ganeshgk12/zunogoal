import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const vapidPublicKey = Deno.env.get('VAPID_PUBLIC_KEY')!
    const vapidPrivateKey = Deno.env.get('VAPID_PRIVATE_KEY')!

    if (!vapidPublicKey || !vapidPrivateKey) {
      throw new Error('VAPID keys not configured')
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    // Get all push subscriptions
    const { data: subscriptions, error: subError } = await supabase
      .from('push_subscriptions')
      .select('*')

    if (subError) {
      console.error('Error fetching subscriptions:', subError)
      throw subError
    }

    console.log(`Found ${subscriptions?.length || 0} subscriptions`)

    const today = new Date().toISOString().split('T')[0]
    const results: { userId: string; success: boolean; message?: string }[] = []

    for (const subscription of subscriptions || []) {
      // Fetch user's pending items
      const [tasksResult, goalsResult, updatesResult] = await Promise.all([
        supabase
          .from('tasks')
          .select('id, title')
          .eq('user_id', subscription.user_id)
          .eq('date', today)
          .eq('completed', false),
        supabase
          .from('daily_goals')
          .select('id, text')
          .eq('user_id', subscription.user_id)
          .eq('date', today)
          .eq('completed', false),
        supabase
          .from('goal_updates')
          .select('id, goal_id, update_date')
          .eq('user_id', subscription.user_id)
          .eq('is_completed', false)
          .eq('is_locked', false)
          .eq('update_date', today)
      ])

      const pendingTasks = tasksResult.data?.length || 0
      const pendingGoals = goalsResult.data?.length || 0
      const pendingUpdates = updatesResult.data?.length || 0
      const totalPending = pendingTasks + pendingGoals + pendingUpdates

      if (totalPending === 0) {
        results.push({ userId: subscription.user_id, success: true, message: 'No pending items' })
        continue
      }

      // Build notification message
      const parts: string[] = []
      if (pendingTasks > 0) parts.push(`${pendingTasks} task${pendingTasks > 1 ? 's' : ''}`)
      if (pendingGoals > 0) parts.push(`${pendingGoals} goal${pendingGoals > 1 ? 's' : ''}`)
      if (pendingUpdates > 0) parts.push(`${pendingUpdates} update${pendingUpdates > 1 ? 's' : ''}`)

      const payload = JSON.stringify({
        title: '📋 GoalSprint Reminder',
        body: `You have ${parts.join(', ')} pending for today!`,
        icon: '/icons/icon-512x512.png',
        tag: 'hourly-reminder'
      })

      try {
        // Send push notification using fetch to the push endpoint
        const response = await fetch(subscription.endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'TTL': '86400',
          },
          body: payload,
        })

        if (response.ok || response.status === 201) {
          results.push({ userId: subscription.user_id, success: true })
          console.log(`Notification sent to ${subscription.user_id}`)
        } else {
          console.error(`Push failed for ${subscription.user_id}: ${response.status}`)
          results.push({ userId: subscription.user_id, success: false, message: `HTTP ${response.status}` })
          
          // Remove invalid subscription
          if (response.status === 404 || response.status === 410) {
            await supabase
              .from('push_subscriptions')
              .delete()
              .eq('id', subscription.id)
            console.log(`Removed invalid subscription for ${subscription.user_id}`)
          }
        }
      } catch (pushError) {
        console.error(`Error sending to ${subscription.user_id}:`, pushError)
        results.push({ userId: subscription.user_id, success: false, message: String(pushError) })
      }
    }

    return new Response(
      JSON.stringify({ success: true, results }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    console.error('Error in send-push-notifications:', error)
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : String(error) }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})