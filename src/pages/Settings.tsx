import SystemSettings from '../components/SystemSettings'
import NameForm from '../components/NameForm'
import PasswordForm from '../components/PasswordForm'

export default function Settings() {
  return (
    <div>
      <div className="page-head">
        <h1>Settings</h1>
      </div>
      <NameForm />
      <PasswordForm />
      <SystemSettings />
    </div>
  )
}
