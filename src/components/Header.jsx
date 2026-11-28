function Header({ onLogout }) {
    return (
        <header className="header">
            <h1>PlayHub</h1>
            <p>Temukan informasi game favoritmu di satu tempat.</p>
            {onLogout && <button onClick={onLogout}>Logout</button>}
        </header>
    );
}

export default Header;
